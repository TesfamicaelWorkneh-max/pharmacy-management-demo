import { randomBytes } from "node:crypto";
import * as returnsRepository from "./returns.repository.js";
import AppError from "../../utils/appError.js";
import {
  calculateProportionalAmount,
  addBaseQuantity,
} from "./returns.calculations.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await returnsRepository.runTransaction(callback);
    } catch (error) {
      const conflict =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.meta?.driverAdapterError?.name ===
          "TransactionWriteConflict" ||
        /could not serialize access due to concurrent update/i.test(
          error.message || ""
        );

      if (!conflict || attempt === 3) throw error;
    }
  }
};

// --------------------------------------------------
// NOTIFICATIONS
// --------------------------------------------------

const notifyActiveManagers = async (
  { type, title, message, referenceId },
  tx
) => {
  const managers = await tx.user.findMany({
    where: {
      role: "MANAGER",
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  if (!managers.length) return;

  await tx.notification.createMany({
    data: managers.map((manager) => ({
      recipientId: manager.id,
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
// ACTOR / DATE / NUMBER HELPERS
// --------------------------------------------------

const assertRole = (actor, role, action) => {
  if (!actor?.id || !actor?.role) {
    throw new AppError(
      "Authenticated user information is required.",
      401
    );
  }

  if (actor.role !== role) {
    throw new AppError(
      `Only ${role.toLowerCase()} users can ${action}.`,
      403
    );
  }
};

const getAddisDateString = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const generateReturnNumber = () => {
  const date = getAddisDateString().replaceAll("-", "");
  const suffix = randomBytes(4).toString("hex").toUpperCase();

  return `RET-${date}-${suffix}`;
};

const toUnits = (value, scale, field = "decimal") => {
  const text = String(value);

  if (!/^\d+(?:\.\d+)?$/.test(text)) {
    throw new AppError(`Invalid ${field}.`, 400);
  }

  const [whole, fraction = ""] = text.split(".");

  if (fraction.length > scale) {
    throw new AppError(
      `${field} exceeds ${scale} decimal places.`,
      400
    );
  }

  return (
    BigInt(whole) * 10n ** BigInt(scale) +
    BigInt(fraction.padEnd(scale, "0") || "0")
  );
};

const fromUnits = (value, scale) => {
  const factor = 10n ** BigInt(scale);

  return `${value / factor}.${String(value % factor).padStart(
    scale,
    "0"
  )}`;
};

const isPositive = (value, scale) => {
  return toUnits(value, scale) > 0n;
};

const getTodayDate = () => {
  return new Date(
    `${getAddisDateString()}T00:00:00.000Z`
  );
};

const assertReturnExists = (record) => {
  if (!record) {
    throw new AppError("Sales return not found.", 404);
  }

  return record;
};

const lockSaleAndReturn = async (returnId, tx) => {
  // Consistent lock order:
  // Sale -> SaleReturn.
  const initial =
    await returnsRepository.findSaleReturnById(returnId, tx);

  assertReturnExists(initial);

  const saleLocked = await returnsRepository.lockSale(
    initial.sale.id,
    tx
  );

  if (!saleLocked) {
    throw new AppError("Completed sale not found.", 404);
  }

  const returnLocked =
    await returnsRepository.lockSaleReturn(returnId, tx);

  if (!returnLocked) {
    throw new AppError("Sales return not found.", 404);
  }

  return assertReturnExists(
    await returnsRepository.findSaleReturnById(returnId, tx)
  );
};

// --------------------------------------------------
// RETURNABLE QUANTITY
// --------------------------------------------------

const calculateReservedQuantities = (existingItems) => {
  const reserved = new Map();

  for (const item of existingItems) {
    const status = item.saleReturn.status;

    const quantity =
      status === "PENDING"
        ? item.requestedBaseQuantity
        : item.approvedBaseQuantity;

    if (quantity === null || quantity === undefined) {
      continue;
    }

    const units = toUnits(
      quantity,
      3,
      "previously returned quantity"
    );

    reserved.set(
      item.allocationId,
      (reserved.get(item.allocationId) || 0n) + units
    );
  }

  return reserved;
};

const buildSaleAllocationMap = (sale) => {
  const map = new Map();

  for (const item of sale.items) {
    for (const allocation of item.batchAllocations) {
      map.set(allocation.id, {
        saleItem: item,
        allocation,
      });
    }
  }

  return map;
};

// --------------------------------------------------
// READ
// --------------------------------------------------

export const getAllSaleReturns = async (actor, filters = {}) => {
  if (!["CASHIER", "MANAGER"].includes(actor?.role)) {
    throw new AppError(
      "Only cashiers and managers can view sales returns.",
      403
    );
  }

  const page = Math.max(
    1,
    Number.parseInt(filters.page, 10) || 1
  );

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(filters.limit, 10) || 10)
  );

  const search =
    typeof filters.search === "string"
      ? filters.search.trim()
      : "";

  const status = filters.status || "ALL";
  const refundStatus = filters.refundStatus || "ALL";

  const allowedStatuses = [
    "ALL",
    "PENDING",
    "APPROVED",
    "REJECTED",
  ];

  const allowedRefundStatuses = [
    "ALL",
    "PENDING",
    "PAID",
  ];

  if (!allowedStatuses.includes(status)) {
    throw new AppError("Invalid sales return status filter.", 400);
  }

  if (!allowedRefundStatuses.includes(refundStatus)) {
    throw new AppError("Invalid refund status filter.", 400);
  }

  const result = await returnsRepository.findAllSaleReturns({
    page,
    limit,
    search,
    status,
    refundStatus,
  });

  // Keep the requested page valid if records were deleted
  // or filters changed while the user was navigating.
  const totalPages = result.pagination.totalPages;
  const validPage = Math.min(
    page,
    Math.max(totalPages, 1)
  );

  if (validPage !== page) {
    return returnsRepository.findAllSaleReturns({
      page: validPage,
      limit,
      search,
      status,
      refundStatus,
    });
  }

  return result;
};

export const getSaleReturnById = async (returnId, actor) => {
  if (!["CASHIER", "MANAGER"].includes(actor?.role)) {
    throw new AppError(
      "Only cashiers and managers can view sales returns.",
      403
    );
  }

  if (!returnId) {
    throw new AppError("Sales return ID is required.", 400);
  }

  return assertReturnExists(
    await returnsRepository.findSaleReturnById(returnId)
  );
};

export const getEligibleSaleItems = async (saleId, actor) => {
  assertRole(actor, "CASHIER", "register a sales return");

  if (!saleId) {
    throw new AppError("Sale ID is required.", 400);
  }

  const sale =
    await returnsRepository.findSaleWithAllocations(saleId);

  if (!sale) {
    throw new AppError("Completed sale not found.", 404);
  }

  const allocations = sale.items.flatMap((item) =>
    item.batchAllocations
  );

  const previous = allocations.length
    ? await returnsRepository.findReturnItemsForAllocations(
        allocations.map((allocation) => allocation.id)
      )
    : [];

  const reserved = calculateReservedQuantities(previous);

  return {
    sale: {
      id: sale.id,
      saleNumber: sale.saleNumber,
      soldAt: sale.soldAt,
      totalAmount: sale.totalAmount,
    },

    items: sale.items.map((item) => ({
      saleItemId: item.id,
      productName: item.productNameSnapshot,
      sku: item.skuSnapshot,
      unitName: item.unitNameSnapshot,
      unitAbbreviation: item.unitAbbreviationSnapshot,
      quantitySold: item.quantity,
      unitConversionToBase: item.unitConversionSnapshot,

      allocations: item.batchAllocations.map((allocation) => {
        const allocated = toUnits(
          allocation.allocatedBaseQuantity,
          3,
          "allocated quantity"
        );

        const alreadyReserved =
          reserved.get(allocation.id) || 0n;

        const available =
          allocated > alreadyReserved
            ? allocated - alreadyReserved
            : 0n;

        return {
          allocationId: allocation.id,
          productBatchId: allocation.productBatchId,
          batchNumber: allocation.productBatch.batchNumber,
          batchStatus: allocation.productBatch.status,
          expiryDate: allocation.productBatch.expiryDate,
          allocatedBaseQuantity:
            allocation.allocatedBaseQuantity,
          previouslyReservedBaseQuantity:
            fromUnits(alreadyReserved, 3),
          returnableBaseQuantity: fromUnits(available, 3),
          sellingPricePerSaleUnit:
            allocation.sellingPricePerSaleUnit,
          lineAmount: allocation.lineAmount,
        };
      }),
    })),
  };
};

// --------------------------------------------------
// CASHIER CREATES A RETURN REQUEST
// --------------------------------------------------

export const createSaleReturn = async (
  saleId,
  data,
  actor
) => {
  assertRole(actor, "CASHIER", "register a sales return");

  if (!saleId) {
    throw new AppError("Sale ID is required.", 400);
  }

  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw new AppError(
      "At least one returned sale allocation is required.",
      400
    );
  }

  const allocationIds = data.items.map(
    (item) => item.allocationId
  );

  if (new Set(allocationIds).size !== allocationIds.length) {
    throw new AppError(
      "Each sale batch allocation may appear only once in a return request.",
      400
    );
  }

  const created = await runTransactionWithRetry(async (tx) => {
    const locked = await returnsRepository.lockSale(
      saleId,
      tx
    );

    if (!locked) {
      throw new AppError("Completed sale not found.", 404);
    }

    const sale =
      await returnsRepository.findSaleWithAllocations(
        saleId,
        tx
      );

    if (!sale) {
      throw new AppError("Completed sale not found.", 404);
    }

    const allocationMap = buildSaleAllocationMap(sale);

    const existing =
      await returnsRepository.findReturnItemsForAllocations(
        allocationIds,
        tx
      );

    const reserved = calculateReservedQuantities(existing);

    const items = data.items.map((requested) => {
      const match = allocationMap.get(
        requested.allocationId
      );

      if (!match) {
        throw new AppError(
          `Sale allocation "${requested.allocationId}" does not belong to this sale.`,
          400
        );
      }

      const requestedUnits = toUnits(
        requested.quantity,
        3,
        "return quantity"
      );

      if (requestedUnits <= 0n) {
        throw new AppError(
          "Return quantity must be greater than zero.",
          400
        );
      }

      const soldUnits = toUnits(
        match.allocation.allocatedBaseQuantity,
        3,
        "sold allocation quantity"
      );

      const reservedUnits =
        reserved.get(requested.allocationId) || 0n;

      const available = soldUnits - reservedUnits;

      if (requestedUnits > available) {
        throw new AppError(
          `Return quantity exceeds the remaining returnable quantity for batch ${match.allocation.productBatch.batchNumber}. Available: ${fromUnits(
            available > 0n ? available : 0n,
            3
          )}.`,
          409
        );
      }

      return {
        saleItemId: match.saleItem.id,
        allocationId: match.allocation.id,
        productId: match.saleItem.productId,
        productBatchId: match.allocation.productBatchId,
        requestedBaseQuantity: fromUnits(
          requestedUnits,
          3
        ),
        itemCondition: requested.itemCondition,
      };
    });

    const createdReturn =
      await returnsRepository.createSaleReturn(
        {
          returnNumber: generateReturnNumber(),
          saleId,
          reason: data.reason,
          notes: data.notes,
          requestedById: actor.id,
          items,
        },
        tx
      );

    // Notify all active managers in the same transaction.
    await notifyActiveManagers(
      {
        type: "SALE_RETURN_REQUESTED",
        title: "New sale return request",
        message: `Cashier submitted return request ${createdReturn.returnNumber} for sale ${sale.saleNumber}.`,
        referenceId: createdReturn.id,
      },
      tx
    );

    return createdReturn;
  });

  return returnsRepository.findSaleReturnById(created.id);
};

// --------------------------------------------------
// MANAGER APPROVES A RETURN
// --------------------------------------------------

export const approveSaleReturn = async (
  returnId,
  data,
  actor
) => {
  assertRole(actor, "MANAGER", "approve sales returns");

  if (!returnId) {
    throw new AppError("Sales return ID is required.", 400);
  }

  return runTransactionWithRetry(async (tx) => {
    const record = await lockSaleAndReturn(
      returnId,
      tx
    );

    if (record.status !== "PENDING") {
      throw new AppError(
        `Only pending returns can be approved. Current status: ${record.status}.`,
        409
      );
    }

    if (
      !Array.isArray(data.items) ||
      data.items.length !== record.items.length
    ) {
      throw new AppError(
        "Approval must include a decision for every return item.",
        400
      );
    }

    const byId = new Map(
      record.items.map((item) => [item.id, item])
    );

    const submittedIds = data.items.map(
      (item) => item.returnItemId
    );

    if (
      new Set(submittedIds).size !== submittedIds.length ||
      submittedIds.some((id) => !byId.has(id))
    ) {
      throw new AppError(
        "Approval contains duplicate or unknown return items.",
        400
      );
    }

    const positiveItems = data.items.filter((item) =>
      isPositive(item.approvedQuantity, 3)
    );

    if (!positiveItems.length) {
      throw new AppError(
        "Approve at least one positive return quantity. Use rejection to decline the entire request.",
        400
      );
    }

    // Lock original batches in sorted order.
    const batchIds = record.items.map(
      (item) => item.productBatchId
    );

    await returnsRepository.lockProductBatches(
      batchIds,
      tx
    );

    // Re-read sale allocations and batch information after locks.
    const sale =
      await returnsRepository.findSaleWithAllocations(
        record.sale.id,
        tx
      );

    if (!sale) {
      throw new AppError("Completed sale not found.", 404);
    }

    const allocationMap = buildSaleAllocationMap(sale);

    const now = new Date();
    const today = getTodayDate();

    let totalRefundUnits = 0n;

    // Prevent repeated RESTOCK operations from overwriting
    // the same batch's quantity during this approval.
    const batchQuantityMap = new Map();

    for (let index = 0; index < data.items.length; index++) {
      const decision = data.items[index];

      const item = byId.get(decision.returnItemId);

      const approvedUnits = toUnits(
        decision.approvedQuantity,
        3,
        "approved quantity"
      );

      const requestedUnits = toUnits(
        item.requestedBaseQuantity,
        3,
        "requested quantity"
      );

      if (
        approvedUnits < 0n ||
        approvedUnits > requestedUnits
      ) {
        throw new AppError(
          "Approved quantity cannot exceed the requested quantity.",
          400
        );
      }

      // Zero approved quantity.
      if (approvedUnits === 0n) {
        if (decision.disposition) {
          throw new AppError(
            "Disposition must be omitted when approved quantity is zero.",
            400
          );
        }

        await returnsRepository.updateSaleReturnItemApproval(
          item.id,
          {
            approvedBaseQuantity: "0.000",
            disposition: null,
            refundAmount: "0.00",
            costAmount: "0.000000",
          },
          tx
        );

        continue;
      }

      if (
        !["RESTOCK", "QUARANTINE", "WRITE_OFF"].includes(
          decision.disposition
        )
      ) {
        throw new AppError(
          "A valid disposition is required for each approved return item.",
          400
        );
      }

      const match = allocationMap.get(item.allocationId);

      if (
        !match ||
        match.saleItem.id !== item.saleItemId
      ) {
        throw new AppError(
          "Return item no longer matches its original sale allocation.",
          409
        );
      }

      const allocation = match.allocation;
      const batch = allocation.productBatch;

      const approvedQuantity = fromUnits(
        approvedUnits,
        3
      );

      // --------------------------------------------------
      // CUMULATIVE REFUND CALCULATION
      // --------------------------------------------------

      const previousItems =
        await returnsRepository.findApprovedReturnItemsForAllocation(
          item.allocationId,
          tx
        );

      const previousApprovedQuantity =
        previousItems.reduce(
          (sum, previous) =>
            sum +
            toUnits(
              previous.approvedBaseQuantity || "0",
              3,
              "previous approved quantity"
            ),
          0n
        );

      const previousRefundUnits =
        previousItems.reduce(
          (sum, previous) =>
            sum +
            toUnits(
              previous.refundAmount || "0",
              2,
              "previous refund"
            ),
          0n
        );

      const allocationQuantity = toUnits(
        allocation.allocatedBaseQuantity,
        3,
        "allocation quantity"
      );

      const cumulativeApprovedQuantity =
        previousApprovedQuantity + approvedUnits;

      if (
        cumulativeApprovedQuantity >
        allocationQuantity
      ) {
        throw new AppError(
          "Approved return quantity exceeds the original allocation quantity.",
          409
        );
      }

      const cumulativeRefund = toUnits(
        calculateProportionalAmount(
          allocation.lineAmount,
          fromUnits(cumulativeApprovedQuantity, 3),
          allocation.allocatedBaseQuantity,
          2
        ),
        2,
        "cumulative refund"
      );

      const allocationTotal = toUnits(
        allocation.lineAmount,
        2,
        "allocation sale amount"
      );

      if (previousRefundUnits > allocationTotal) {
        throw new AppError(
          "Previous refunds exceed the original allocation amount.",
          409
        );
      }

      const refundUnits =
        cumulativeRefund - previousRefundUnits;

      if (refundUnits < 0n) {
        throw new AppError(
          "Calculated refund cannot be negative.",
          409
        );
      }

      // --------------------------------------------------
      // COST CALCULATION
      // --------------------------------------------------

      const calculatedCost = toUnits(
        calculateProportionalAmount(
          allocation.costAmount,
          approvedQuantity,
          allocation.allocatedBaseQuantity,
          6
        ),
        6,
        "calculated cost"
      );

      let quantityBefore = null;
      let quantityAfter = null;
      let returnBatchId = null;

      // --------------------------------------------------
      // RESTOCK
      // --------------------------------------------------

      if (decision.disposition === "RESTOCK") {
        if (item.itemCondition !== "SEALED") {
          throw new AppError(
            `Batch ${batch.batchNumber} cannot be restocked because the returned item condition is ${item.itemCondition}. Choose QUARANTINE or WRITE_OFF.`,
            409
          );
        }

        if (
          batch.status !== "ACTIVE" ||
          (batch.expiryDate && batch.expiryDate < today)
        ) {
          throw new AppError(
            `Batch ${batch.batchNumber} is not eligible for restocking. Choose QUARANTINE or WRITE_OFF.`,
            409
          );
        }

        // Use the latest quantity if another return item
        // in this transaction already updated this batch.
        quantityBefore = batchQuantityMap.has(batch.id)
          ? batchQuantityMap.get(batch.id)
          : batch.remainingQuantity.toString();

        quantityAfter = addBaseQuantity(
          quantityBefore,
          approvedQuantity
        );

        await returnsRepository.updateBatchQuantity(
          batch.id,
          quantityAfter,
          tx
        );

        batchQuantityMap.set(
          batch.id,
          quantityAfter
        );
      }

      // --------------------------------------------------
      // QUARANTINE
      // --------------------------------------------------

      else if (decision.disposition === "QUARANTINE") {
        const quarantineBatch =
          await returnsRepository.createQuarantineBatch(
            {
              productId: item.productId,
              batchNumber: `RT-${record.returnNumber}-${index + 1}`,
              purchasePrice: allocation.unitCostSnapshot,
              sellingPrice: batch.sellingPrice,
              quantity: approvedQuantity,
              expiryDate: batch.expiryDate,
              receivedAt: now,
              unitPrices: batch.unitPrices,
            },
            tx
          );

        returnBatchId = quarantineBatch.id;

        quantityBefore = "0.000";
        quantityAfter = approvedQuantity;
      }

      // --------------------------------------------------
      // STOCK MOVEMENT
      // --------------------------------------------------

      if (decision.disposition !== "WRITE_OFF") {
        const movementBatchId =
          returnBatchId || batch.id;

        await returnsRepository.createStockMovement(
          {
            productId: item.productId,
            productBatchId: movementBatchId,
            quantityDelta: approvedQuantity,
            quantityBefore,
            quantityAfter,
            unitCostSnapshot:
              allocation.unitCostSnapshot.toString(),
            referenceId: item.id,
            reason: `Approved customer return ${record.returnNumber}.`,
            notes: data.reviewNotes,
            createdById: actor.id,
            occurredAt: now,
          },
          tx
        );
      }

      // --------------------------------------------------
      // SAVE APPROVED RETURN ITEM
      // --------------------------------------------------

      await returnsRepository.updateSaleReturnItemApproval(
        item.id,
        {
          approvedBaseQuantity: approvedQuantity,
          disposition: decision.disposition,
          refundAmount: fromUnits(refundUnits, 2),
          costAmount: fromUnits(calculatedCost, 6),
          quantityBefore,
          quantityAfter,
          returnBatchId,
        },
        tx
      );

      totalRefundUnits += refundUnits;
    }

    // --------------------------------------------------
    // VALIDATE TOTAL REFUNDS AGAINST ORIGINAL SALE
    // --------------------------------------------------

    const previousSaleReturns =
      await returnsRepository.findApprovedReturnsForSale(
        record.sale.id,
        tx
      );

    const previousSaleRefundUnits =
      previousSaleReturns.reduce(
        (sum, previous) =>
          sum +
          toUnits(
            previous.refundAmount,
            2,
            "previous sale refund"
          ),
        0n
      );

    const saleTotalUnits = toUnits(
      record.sale.totalAmount,
      2,
      "sale total"
    );

    if (
      previousSaleRefundUnits + totalRefundUnits >
      saleTotalUnits
    ) {
      throw new AppError(
        "Approved refunds would exceed the original sale amount.",
        409
      );
    }

    // --------------------------------------------------
    // APPROVE RETURN
    // --------------------------------------------------

    await returnsRepository.updateSaleReturnStatus(
      returnId,
      {
        status: "APPROVED",
        reviewedById: actor.id,
        reviewedAt: now,
        reviewNotes: data.reviewNotes ?? null,
        refundAmount: fromUnits(totalRefundUnits, 2),
        refundStatus:
          totalRefundUnits > 0n ? "PENDING" : null,
      },
      tx
    );

    // Notify the cashier who submitted the return request.
    await notifyUser(
      {
        recipientId: record.requestedById,
        type: "SALE_RETURN_APPROVED",
        title: "Sale return approved",
        message: `Your return request ${record.returnNumber} has been approved. Approved refund: ETB ${fromUnits(totalRefundUnits, 2)}.`,
        referenceId: record.id,
      },
      tx
    );

    return returnsRepository.findSaleReturnById(
      returnId,
      tx
    );
  });
};

// --------------------------------------------------
// MANAGER REJECTS A RETURN
// --------------------------------------------------

export const rejectSaleReturn = async (
  returnId,
  reason,
  actor
) => {
  assertRole(actor, "MANAGER", "reject sales returns");

  if (!returnId) {
    throw new AppError("Sales return ID is required.", 400);
  }

  return runTransactionWithRetry(async (tx) => {
    const record = await lockSaleAndReturn(
      returnId,
      tx
    );

    if (record.status !== "PENDING") {
      throw new AppError(
        `Only pending returns can be rejected. Current status: ${record.status}.`,
        409
      );
    }

    await returnsRepository.updateSaleReturnStatus(
      returnId,
      {
        status: "REJECTED",
        reviewedById: actor.id,
        reviewedAt: new Date(),
        reviewNotes: reason,
      },
      tx
    );

    // Notify the cashier who submitted the return request.
    await notifyUser(
      {
        recipientId: record.requestedById,
        type: "SALE_RETURN_REJECTED",
        title: "Sale return rejected",
        message: `Your return request ${record.returnNumber} was rejected. Reason: ${reason}`,
        referenceId: record.id,
      },
      tx
    );

    return returnsRepository.findSaleReturnById(
      returnId,
      tx
    );
  });
};

// --------------------------------------------------
// CASHIER RECORDS A REFUND PAYOUT
// --------------------------------------------------

export const recordRefundPayout = async (
  returnId,
  data,
  actor
) => {
  assertRole(
    actor,
    "CASHIER",
    "record customer refund payouts"
  );

  if (!returnId) {
    throw new AppError("Sales return ID is required.", 400);
  }

  const amountUnits = toUnits(
    data.amount,
    2,
    "refund amount"
  );

  if (amountUnits <= 0n) {
    throw new AppError(
      "Refund payout amount must be greater than zero.",
      400
    );
  }

  if (
    ["CBE", "TELEBIRR", "BANK_TRANSFER"].includes(
      data.method
    ) &&
    !data.referenceNumber
  ) {
    throw new AppError(
      "A transaction reference is required for this refund method.",
      400
    );
  }

  return runTransactionWithRetry(async (tx) => {
    const record = await lockSaleAndReturn(
      returnId,
      tx
    );

    if (record.status !== "APPROVED") {
      throw new AppError(
        "Only approved sales returns can be refunded.",
        409
      );
    }

    if (!isPositive(record.refundAmount, 2)) {
      throw new AppError(
        "This approved return has no refundable amount.",
        409
      );
    }

    const previous =
      await returnsRepository.findRefundsForReturn(
        returnId,
        tx
      );

    const paidUnits = previous.reduce(
      (sum, refund) =>
        sum +
        toUnits(
          refund.amount,
          2,
          "previous refund payout"
        ),
      0n
    );

    const approvedUnits = toUnits(
      record.refundAmount,
      2,
      "approved refund amount"
    );

    if (paidUnits > approvedUnits) {
      throw new AppError(
        "Recorded refund payouts exceed the approved refund amount.",
        409
      );
    }

    const remaining = approvedUnits - paidUnits;

    if (amountUnits > remaining) {
      throw new AppError(
        `Refund payout exceeds the remaining approved amount of ETB ${fromUnits(
          remaining,
          2
        )}.`,
        409
      );
    }

    await returnsRepository.createReturnRefund(
      {
        returnId,
        method: data.method,
        amount: data.amount,
        referenceNumber: data.referenceNumber,
        notes: data.notes,
        paidById: actor.id,
        paidAt: new Date(),
      },
      tx
    );

    if (amountUnits === remaining) {
      await returnsRepository.updateSaleReturnStatus(
        returnId,
        { refundStatus: "PAID" },
        tx
      );
    }

    return returnsRepository.findSaleReturnById(
      returnId,
      tx
    );
  });
};
