

import { randomBytes } from "node:crypto";
import * as salesOrderRepository from "./sales-order.repository.js";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await salesOrderRepository.runTransaction(callback);
    } catch (error) {
      const isSerializationConflict =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.meta?.driverAdapterError?.name ===
          "TransactionWriteConflict" ||
        /could not serialize access due to concurrent update/i.test(
          error.message || ""
        );

      if (!isSerializationConflict || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// NOTIFICATIONS
// --------------------------------------------------

const notifyActiveCashiers = async (
  { type, title, message, referenceId },
  tx
) => {
  const cashiers = await tx.user.findMany({
    where: {
      role: "CASHIER",
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  if (!cashiers.length) return;

  await tx.notification.createMany({
    data: cashiers.map((cashier) => ({
      recipientId: cashier.id,
      type,
      title,
      message,
      referenceId,
    })),
  });
};

const notifyUser = async (
  { recipientId, type, title, message, referenceId },
  tx
) => {
  if (!recipientId) return;

  await tx.notification.create({
    data: {
      recipientId,
      type,
      title,
      message,
      referenceId,
    },
  });
};

// --------------------------------------------------
// COMMON HELPERS
// --------------------------------------------------

const assertActor = (actor) => {
  if (!actor?.id || !actor?.role) {
    throw new AppError("Authenticated user information is required.", 401);
  }

  if (!["MANAGER", "CASHIER", "SELLER"].includes(actor.role)) {
    throw new AppError("You are not authorized to perform this action.", 403);
  }
};

const generateOrderNumber = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  const date = `${values.year}${values.month}${values.day}`;
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `SO-${date}-${random}`;
};

const isTerminalStatus = (status) =>
  ["CANCELLED", "CONVERTED_TO_SALE"].includes(status);

const assertCanEditOrder = (order, actor) => {
  if (isTerminalStatus(order.status)) {
    throw new AppError("This sales order can no longer be modified.", 409);
  }

  const isSellerEditing =
    actor.role === "SELLER" &&
    order.sellerId === actor.id &&
    ["DRAFT", "RETURNED_TO_SELLER"].includes(order.status);

  const isAssignedCashierEditing =
    actor.role === "CASHIER" &&
    order.cashierId === actor.id &&
    order.status === "IN_REVIEW";

  if (!isSellerEditing && !isAssignedCashierEditing) {
    throw new AppError(
      "You are not authorized to modify this sales order in its current state.",
      403
    );
  }
};

const assertSellerOwnsOrder = (order, actor) => {
  if (actor.role !== "SELLER" || order.sellerId !== actor.id) {
    throw new AppError(
      "You are not authorized to perform this action on this order.",
      403
    );
  }
};

const assertAssignedCashier = (order, actor) => {
  if (
    actor.role !== "CASHIER" ||
    order.cashierId !== actor.id
  ) {
    throw new AppError(
      "Only the assigned cashier can perform this action.",
      403
    );
  }
};

// --------------------------------------------------
// EXACT DECIMAL QUANTITY ADDITION
// --------------------------------------------------

const toScaledQuantity = (value) => {
  const normalized = String(value);

  if (!/^\d+(?:\.\d{1,3})?$/.test(normalized)) {
    throw new AppError("Invalid sales order quantity.", 400);
  }

  const [integerPart, decimalPart = ""] = normalized.split(".");

  return (
    BigInt(integerPart) * 1000n +
    BigInt(decimalPart.padEnd(3, "0"))
  );
};

const fromScaledQuantity = (value) => {
  const integerPart = value / 1000n;
  const decimalPart = String(value % 1000n).padStart(3, "0");

  return `${integerPart}.${decimalPart}`;
};

const addQuantities = (first, second) => {
  const result =
    toScaledQuantity(first) + toScaledQuantity(second);

  if (result <= 0n) {
    throw new AppError("The resulting quantity must be positive.", 400);
  }

  // Decimal(14,3) supports at most 11 integer digits.
  if (result >= 100000000000000n) {
    throw new AppError("The resulting quantity is too large.", 400);
  }

  return fromScaledQuantity(result);
};

// --------------------------------------------------
// PRODUCT LOCKING
// --------------------------------------------------

const lockOrderProducts = async (items, tx) => {
  const productIds = [
    ...new Set(items.map((item) => item.productId)),
  ].sort();

  for (const productId of productIds) {
    await salesOrderRepository.lockProduct(productId, tx);
  }
};

// --------------------------------------------------
// PRODUCT AND UNIT VALIDATION
// --------------------------------------------------

const prepareSalesOrderItem = async (item, db) => {
  const product =
    await salesOrderRepository.findProductForSalesOrder(
      item.productId,
      db
    );

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  if (!product.isActive) {
    throw new AppError(
      `Cannot add inactive product "${product.name}" to a sales order.`,
      409
    );
  }

  const unit =
    await salesOrderRepository.findProductUnitForSalesOrder(
      item.productUnitId,
      db
    );

  if (!unit || unit.productId !== product.id) {
    throw new AppError(
      "The selected product unit does not belong to this product.",
      400
    );
  }

  if (!unit.isActive) {
    throw new AppError(
      "Cannot sell using an inactive product unit.",
      409
    );
  }

  if (!unit.isSellable) {
    throw new AppError(
      "The selected product unit is not configured for selling.",
      409
    );
  }

  if (Number(unit.conversionToBaseUnit) <= 0) {
    throw new AppError(
      "The selected product unit has an invalid conversion factor.",
      409
    );
  }

  return {
    productId: product.id,
    productUnitId: unit.id,

    productNameSnapshot: product.name,
    skuSnapshot: product.sku,

    unitNameSnapshot: unit.name,
    unitAbbreviationSnapshot: unit.abbreviation,
    unitConversionSnapshot: String(unit.conversionToBaseUnit),
  };
};

// --------------------------------------------------
// EVENT HISTORY
// --------------------------------------------------

const recordEvent = async (
  {
    orderId,
    actorId,
    eventType,
    fromStatus,
    toStatus,
    notes,
  },
  tx
) => {
  return salesOrderRepository.createSalesOrderEvent(
    {
      orderId,
      actorId,
      eventType,
      fromStatus,
      toStatus,
      notes,
    },
    tx
  );
};

// --------------------------------------------------
// GET SALES ORDERS
// --------------------------------------------------

export const getAllSalesOrders = async (
  actor,
  { page = 1, limit = 20, status } = {}
) => {
  assertActor(actor);

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(
    100,
    Math.max(1, Number(limit) || 20)
  );

  const allowedStatuses = [
    "DRAFT",
    "SUBMITTED",
    "IN_REVIEW",
    "RETURNED_TO_SELLER",
    "CANCELLED",
    "CONVERTED_TO_SALE",
  ];

  if (status !== undefined && !allowedStatuses.includes(status)) {
    throw new AppError("Invalid sales order status filter.", 400);
  }

  const where = {};

  if (actor.role === "SELLER") {
    where.sellerId = actor.id;

    if (status !== undefined) {
      where.status = status;
    }
  }

  if (actor.role === "CASHIER") {
    if (status === "CONVERTED_TO_SALE") {
      // Only completed sales handled by this cashier.
      where.cashierId = actor.id;
      where.status = "CONVERTED_TO_SALE";
    } else if (status !== undefined) {
      where.AND = [
        {
          OR: [
            { status: "SUBMITTED" },
            {
              cashierId: actor.id,
              status: "IN_REVIEW",
            },
          ],
        },
        { status },
      ];
    } else {
      // Default cashier queue.
      where.OR = [
        { status: "SUBMITTED" },
        {
          cashierId: actor.id,
          status: "IN_REVIEW",
        },
      ];
    }
  }

  // Managers can see all orders or filter by status.
  if (actor.role === "MANAGER" && status !== undefined) {
    where.status = status;
  }

  const skip = (parsedPage - 1) * parsedLimit;

  const [orders, total] = await Promise.all([
    salesOrderRepository.findAllSalesOrders({
      skip,
      take: parsedLimit,
      where,
    }),
    salesOrderRepository.countSalesOrders(where),
  ]);

  return {
    orders,
    pagination: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

export const getSalesOrderById = async (orderId, actor) => {
  assertActor(actor);

  const order =
    await salesOrderRepository.findSalesOrderById(orderId);

  if (!order) {
    throw new AppError("Sales order not found.", 404);
  }

  if (actor.role === "SELLER" && order.sellerId !== actor.id) {
    throw new AppError("You are not authorized to view this order.", 403);
  }

  if (
    actor.role === "CASHIER" &&
    order.status !== "SUBMITTED" &&
    order.cashierId !== actor.id
  ) {
    throw new AppError("You are not authorized to view this order.", 403);
  }

  return order;
};

// --------------------------------------------------
// CREATE SALES ORDER
// --------------------------------------------------

export const createSalesOrder = async (orderData, actor) => {
  assertActor(actor);

  if (actor.role !== "SELLER") {
    throw new AppError("Only sellers can create sales orders.", 403);
  }

  const createdOrder = await runTransactionWithRetry(async (tx) => {
    await lockOrderProducts(orderData.items, tx);

    const preparedItems = [];

    for (const item of orderData.items) {
      const prepared = await prepareSalesOrderItem(item, tx);

      preparedItems.push({
        ...prepared,
        quantity: item.quantity,
      });
    }

    const order = await salesOrderRepository.createSalesOrder(
      {
        orderNumber: generateOrderNumber(),
        sellerId: actor.id,
        sellerNotes: orderData.sellerNotes,
        items: preparedItems,
      },
      tx
    );

    await recordEvent(
      {
        orderId: order.id,
        actorId: actor.id,
        eventType: "CREATED",
        fromStatus: null,
        toStatus: "DRAFT",
        notes: "Sales order created.",
      },
      tx
    );

    return order;
  });

  return salesOrderRepository.findSalesOrderById(createdOrder.id);
};

// --------------------------------------------------
// ADD SALES ORDER ITEM
// --------------------------------------------------

export const addSalesOrderItem = async (
  orderId,
  itemData,
  actor
) => {
  assertActor(actor);

  await runTransactionWithRetry(async (tx) => {
    await salesOrderRepository.lockSalesOrder(orderId, tx);

    const order =
      await salesOrderRepository.findSalesOrderForUpdate(
        orderId,
        tx
      );

    if (!order) {
      throw new AppError("Sales order not found.", 404);
    }

    assertCanEditOrder(order, actor);

    await salesOrderRepository.lockProduct(itemData.productId, tx);

    const prepared = await prepareSalesOrderItem(itemData, tx);

    const existingItem =
      await salesOrderRepository.findSalesOrderItemByOrderAndProduct(
        orderId,
        itemData.productId,
        tx
      );

    if (existingItem) {
      if (existingItem.productUnitId !== itemData.productUnitId) {
        throw new AppError(
          "This product already exists in the order with a different unit. Remove the existing item before adding it with another unit.",
          409
        );
      }

      const newQuantity = addQuantities(
        existingItem.quantity,
        itemData.quantity
      );

      await salesOrderRepository.updateSalesOrderItem(
        existingItem.id,
        newQuantity,
        tx
      );

      await recordEvent(
        {
          orderId,
          actorId: actor.id,
          eventType: "ITEM_UPDATED",
          fromStatus: order.status,
          toStatus: order.status,
          notes: `Quantity increased for ${existingItem.productNameSnapshot}.`,
        },
        tx
      );
    } else {
      await salesOrderRepository.createSalesOrderItem(
        orderId,
        {
          ...prepared,
          quantity: itemData.quantity,
        },
        tx
      );

      await recordEvent(
        {
          orderId,
          actorId: actor.id,
          eventType: "ITEM_ADDED",
          fromStatus: order.status,
          toStatus: order.status,
          notes: `Added ${prepared.productNameSnapshot} to the order.`,
        },
        tx
      );
    }
  });

  return salesOrderRepository.findSalesOrderById(orderId);
};

// --------------------------------------------------
// UPDATE SALES ORDER ITEM QUANTITY
// --------------------------------------------------

export const updateSalesOrderItem = async (
  orderId,
  itemId,
  quantity,
  actor
) => {
  assertActor(actor);

  await runTransactionWithRetry(async (tx) => {
    await salesOrderRepository.lockSalesOrder(orderId, tx);

    const order =
      await salesOrderRepository.findSalesOrderForUpdate(
        orderId,
        tx
      );

    if (!order) {
      throw new AppError("Sales order not found.", 404);
    }

    assertCanEditOrder(order, actor);

    const item =
      await salesOrderRepository.findSalesOrderItemForOrder(
        orderId,
        itemId,
        tx
      );

    if (!item) {
      throw new AppError(
        "Sales order item not found.",
        404
      );
    }

    await salesOrderRepository.updateSalesOrderItem(
      itemId,
      quantity,
      tx
    );

    await recordEvent(
      {
        orderId,
        actorId: actor.id,
        eventType: "ITEM_UPDATED",
        fromStatus: order.status,
        toStatus: order.status,
        notes: `Updated quantity for ${item.productNameSnapshot}.`,
      },
      tx
    );
  });

  return salesOrderRepository.findSalesOrderById(orderId);
};

// --------------------------------------------------
// REMOVE SALES ORDER ITEM
// --------------------------------------------------

export const removeSalesOrderItem = async (
  orderId,
  itemId,
  actor
) => {
  assertActor(actor);

  await runTransactionWithRetry(async (tx) => {
    await salesOrderRepository.lockSalesOrder(orderId, tx);

    const order =
      await salesOrderRepository.findSalesOrderForUpdate(
        orderId,
        tx
      );

    if (!order) {
      throw new AppError("Sales order not found.", 404);
    }

    assertCanEditOrder(order, actor);

    const item =
      await salesOrderRepository.findSalesOrderItemForOrder(
        orderId,
        itemId,
        tx
      );

    if (!item) {
      throw new AppError(
        "Sales order item not found.",
        404
      );
    }

    await salesOrderRepository.deleteSalesOrderItem(
      itemId,
      tx
    );

    await recordEvent(
      {
        orderId,
        actorId: actor.id,
        eventType: "ITEM_REMOVED",
        fromStatus: order.status,
        toStatus: order.status,
        notes: `Removed ${item.productNameSnapshot} from the order.`,
      },
      tx
    );
  });

  return salesOrderRepository.findSalesOrderById(orderId);
};

// --------------------------------------------------
// UPDATE SALES ORDER NOTES
// --------------------------------------------------

export const updateSalesOrderNotes = async (
  orderId,
  notesData,
  actor
) => {
  assertActor(actor);

  await runTransactionWithRetry(async (tx) => {
    await salesOrderRepository.lockSalesOrder(orderId, tx);

    const order =
      await salesOrderRepository.findSalesOrderForUpdate(
        orderId,
        tx
      );

    if (!order) {
      throw new AppError("Sales order not found.", 404);
    }

    assertCanEditOrder(order, actor);

    if (actor.role === "SELLER") {
      if (notesData.cashierNotes !== undefined) {
        throw new AppError(
          "Sellers cannot modify cashier notes.",
          403
        );
      }

      await salesOrderRepository.updateSalesOrder(
        orderId,
        {
          sellerNotes: notesData.sellerNotes,
        },
        tx
      );
    } else if (actor.role === "CASHIER") {
      if (notesData.sellerNotes !== undefined) {
        throw new AppError(
          "Cashiers cannot modify seller notes.",
          403
        );
      }

      await salesOrderRepository.updateSalesOrder(
        orderId,
        {
          cashierNotes: notesData.cashierNotes,
        },
        tx
      );
    } else {
      throw new AppError(
        "Managers cannot modify sales order notes through this operation.",
        403
      );
    }
  });

  return salesOrderRepository.findSalesOrderById(orderId);
};

// --------------------------------------------------
// SUBMIT SALES ORDER
// --------------------------------------------------

export const submitSalesOrder = async (orderId, actor) => {
  assertActor(actor);

  if (actor.role !== "SELLER") {
    throw new AppError("Only sellers can submit sales orders.", 403);
  }

  await runTransactionWithRetry(async (tx) => {
    await salesOrderRepository.lockSalesOrder(orderId, tx);

    const order =
      await salesOrderRepository.findSalesOrderForUpdate(
        orderId,
        tx
      );

    if (!order) {
      throw new AppError("Sales order not found.", 404);
    }

    assertSellerOwnsOrder(order, actor);

    if (!["DRAFT", "RETURNED_TO_SELLER"].includes(order.status)) {
      throw new AppError(
        "Only draft or returned orders can be submitted.",
        409
      );
    }

    const fullOrder =
      await salesOrderRepository.findSalesOrderById(
        orderId,
        tx
      );

    if (!fullOrder.items.length) {
      throw new AppError(
        "Cannot submit an empty sales order.",
        400
      );
    }

    const previousStatus = order.status;

    await salesOrderRepository.submitSalesOrder(
      orderId,
      new Date(),
      tx
    );

    await recordEvent(
      {
        orderId,
        actorId: actor.id,
        eventType: "SUBMITTED",
        fromStatus: previousStatus,
        toStatus: "SUBMITTED",
        notes: "Sales order submitted to the cashier queue.",
      },
      tx
    );

    // Notify active cashiers. Use a different notification
    // when a seller resubmits an order after correction.
    await notifyActiveCashiers(
      {
        type:
          previousStatus === "RETURNED_TO_SELLER"
            ? "SALES_ORDER_RESUBMITTED"
            : "SALES_ORDER_SUBMITTED",
        title:
          previousStatus === "RETURNED_TO_SELLER"
            ? "Sales order resubmitted"
            : "New sales order submitted",
        message:
          previousStatus === "RETURNED_TO_SELLER"
            ? `Seller resubmitted sales order ${order.orderNumber} after correction.`
            : `Seller submitted sales order ${order.orderNumber} for cashier review.`,
        referenceId: order.id,
      },
      tx
    );
  });

  return salesOrderRepository.findSalesOrderById(orderId);
};

// --------------------------------------------------
// CASHIER CLAIMS SALES ORDER
// --------------------------------------------------

export const claimSalesOrder = async (orderId, actor) => {
  assertActor(actor);

  if (actor.role !== "CASHIER") {
    throw new AppError("Only cashiers can claim sales orders.", 403);
  }

  await runTransactionWithRetry(async (tx) => {
    await salesOrderRepository.lockSalesOrder(orderId, tx);

    const order =
      await salesOrderRepository.findSalesOrderForUpdate(
        orderId,
        tx
      );

    if (!order) {
      throw new AppError("Sales order not found.", 404);
    }

    if (order.status !== "SUBMITTED") {
      throw new AppError(
        "Only submitted orders can be claimed.",
        409
      );
    }

    await salesOrderRepository.claimSalesOrder(
      orderId,
      actor.id,
      new Date(),
      tx
    );

    await recordEvent(
      {
        orderId,
        actorId: actor.id,
        eventType: "CLAIMED",
        fromStatus: "SUBMITTED",
        toStatus: "IN_REVIEW",
        notes: "Sales order claimed by cashier.",
      },
      tx
    );

    // Notify the seller that their order has been claimed.
    await notifyUser(
      {
        recipientId: order.sellerId,
        type: "SALES_ORDER_CLAIMED",
        title: "Sales order claimed",
        message: `Cashier claimed your sales order ${order.orderNumber} and is reviewing it.`,
        referenceId: order.id,
      },
      tx
    );
  });

  return salesOrderRepository.findSalesOrderById(orderId);
};

// --------------------------------------------------
// CASHIER RETURNS ORDER TO SELLER
// --------------------------------------------------

export const returnSalesOrderToSeller = async (
  orderId,
  reason,
  actor
) => {
  assertActor(actor);

  if (actor.role !== "CASHIER") {
    throw new AppError(
      "Only cashiers can return orders to sellers.",
      403
    );
  }

  await runTransactionWithRetry(async (tx) => {
    await salesOrderRepository.lockSalesOrder(orderId, tx);

    const order =
      await salesOrderRepository.findSalesOrderForUpdate(
        orderId,
        tx
      );

    if (!order) {
      throw new AppError("Sales order not found.", 404);
    }

    assertAssignedCashier(order, actor);

    if (order.status !== "IN_REVIEW") {
      throw new AppError(
        "Only orders currently under review can be returned.",
        409
      );
    }

    await salesOrderRepository.returnSalesOrderToSeller(
      orderId,
      new Date(),
      tx
    );

    await recordEvent(
      {
        orderId,
        actorId: actor.id,
        eventType: "RETURNED_TO_SELLER",
        fromStatus: "IN_REVIEW",
        toStatus: "RETURNED_TO_SELLER",
        notes: reason,
      },
      tx
    );

    // Notify the seller with the cashier's correction reason.
    await notifyUser(
      {
        recipientId: order.sellerId,
        type: "SALES_ORDER_RETURNED",
        title: "Sales order returned for correction",
        message: `Cashier returned sales order ${order.orderNumber} for correction. Reason: ${reason}`,
        referenceId: order.id,
      },
      tx
    );
  });

  return salesOrderRepository.findSalesOrderById(orderId);
};

// --------------------------------------------------
// CANCEL SALES ORDER
// --------------------------------------------------

export const cancelSalesOrder = async (
  orderId,
  reason,
  actor
) => {
  assertActor(actor);

  await runTransactionWithRetry(async (tx) => {
    await salesOrderRepository.lockSalesOrder(orderId, tx);

    const order =
      await salesOrderRepository.findSalesOrderForUpdate(
        orderId,
        tx
      );

    if (!order) {
      throw new AppError("Sales order not found.", 404);
    }

    if (isTerminalStatus(order.status)) {
      throw new AppError(
        "This sales order has already been completed or cancelled.",
        409
      );
    }

    const isManager = actor.role === "MANAGER";

    const isOwningSeller =
      actor.role === "SELLER" &&
      order.sellerId === actor.id &&
      ["DRAFT", "RETURNED_TO_SELLER"].includes(order.status);

    const isAssignedCashier =
      actor.role === "CASHIER" &&
      order.cashierId === actor.id &&
      order.status === "IN_REVIEW";

    if (!isManager && !isOwningSeller && !isAssignedCashier) {
      throw new AppError(
        "You are not authorized to cancel this sales order.",
        403
      );
    }

    await salesOrderRepository.cancelSalesOrder(
      orderId,
      new Date(),
      tx
    );

    await recordEvent(
      {
        orderId,
        actorId: actor.id,
        eventType: "CANCELLED",
        fromStatus: order.status,
        toStatus: "CANCELLED",
        notes: reason,
      },
      tx
    );

    // Notify the other party involved in the order.
    const recipientIds = new Set();

    if (actor.id !== order.sellerId) {
      recipientIds.add(order.sellerId);
    }

    if (order.cashierId && actor.id !== order.cashierId) {
      recipientIds.add(order.cashierId);
    }

    for (const recipientId of recipientIds) {
      await notifyUser(
        {
          recipientId,
          type: "SYSTEM",
          title: "Sales order cancelled",
          message: `Sales order ${order.orderNumber} was cancelled. Reason: ${reason}`,
          referenceId: order.id,
        },
        tx
      );
    }
  });

  return salesOrderRepository.findSalesOrderById(orderId);
};
