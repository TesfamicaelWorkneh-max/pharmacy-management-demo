
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as salesOrderRepository from "./sales-order.repository.js";

// Existing local test records.
// Do not use these fixtures against production databases.
const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

const BASE_UNIT_ID =
  "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

// --------------------------------------------------
// CREATE AND READ SALES ORDER
// --------------------------------------------------

test("creates and reads a draft sales order with its items and event history", async () => {
  let orderId;

  const orderNumber =
    `SO-TEST-${randomBytes(5).toString("hex").toUpperCase()}`;

  try {
    // Verify the existing fixtures before creating records.
    const [manager, product, productUnit] = await Promise.all([
      prisma.user.findUnique({
        where: { id: MANAGER_ID },
        select: { id: true },
      }),

      salesOrderRepository.findProductForSalesOrder(PRODUCT_ID),

      salesOrderRepository.findProductUnitForSalesOrder(
        BASE_UNIT_ID
      ),
    ]);

    assert.ok(manager, "Manager test fixture must exist.");
    assert.ok(product, "Product test fixture must exist.");
    assert.ok(productUnit, "Product unit test fixture must exist.");

    assert.equal(productUnit.productId, PRODUCT_ID);
    assert.equal(productUnit.isActive, true);
    assert.equal(productUnit.isSellable, true);

    // Create the order and its first item.
    const createdOrder =
      await salesOrderRepository.runTransaction(async (tx) => {
        const order = await salesOrderRepository.createSalesOrder(
          {
            orderNumber,
            sellerId: MANAGER_ID,
            sellerNotes: "Sales order repository integration test",

            items: [
              {
                productId: PRODUCT_ID,
                productUnitId: BASE_UNIT_ID,
                quantity: "2.000",

                productNameSnapshot: product.name,
                skuSnapshot: product.sku,
                unitNameSnapshot: productUnit.name,
                unitAbbreviationSnapshot:
                  productUnit.abbreviation,
                unitConversionSnapshot:
                  productUnit.conversionToBaseUnit.toString(),
              },
            ],
          },
          tx
        );

        await salesOrderRepository.createSalesOrderEvent(
          {
            orderId: order.id,
            actorId: MANAGER_ID,
            eventType: "CREATED",
            fromStatus: null,
            toStatus: "DRAFT",
            notes: "Integration test order created",
          },
          tx
        );

        return order;
      });

    orderId = createdOrder.id;

    assert.ok(orderId);
    assert.equal(createdOrder.orderNumber, orderNumber);
    assert.equal(createdOrder.status, "DRAFT");
    assert.equal(createdOrder.sellerId, MANAGER_ID);

    // Read the full order.
    const fullOrder =
      await salesOrderRepository.findSalesOrderById(orderId);

    assert.ok(fullOrder);

    assert.equal(fullOrder.orderNumber, orderNumber);
    assert.equal(fullOrder.status, "DRAFT");
    assert.equal(fullOrder.seller.id, MANAGER_ID);
    assert.equal(fullOrder.items.length, 1);

    const item = fullOrder.items[0];

    assert.equal(item.productId, PRODUCT_ID);
    assert.equal(item.productUnitId, BASE_UNIT_ID);
    assert.equal(Number(item.quantity), 2);

    // Verify product snapshots.
    assert.equal(item.productNameSnapshot, product.name);
    assert.equal(item.skuSnapshot, product.sku);
    assert.equal(item.unitNameSnapshot, productUnit.name);
    assert.equal(
      item.unitAbbreviationSnapshot,
      productUnit.abbreviation
    );
    assert.equal(
      Number(item.unitConversionSnapshot),
      Number(productUnit.conversionToBaseUnit)
    );

    // Verify the actual related records.
    assert.equal(item.product.id, PRODUCT_ID);
    assert.equal(item.productUnit.id, BASE_UNIT_ID);
    assert.equal(item.productUnit.productId, undefined);

    // Verify lookup functions.
    const byNumber =
      await salesOrderRepository.findSalesOrderByNumber(
        orderNumber
      );

    assert.ok(byNumber);
    assert.equal(byNumber.id, orderId);

    const forUpdate =
      await salesOrderRepository.findSalesOrderForUpdate(orderId);

    assert.ok(forUpdate);
    assert.equal(forUpdate.status, "DRAFT");
    assert.equal(forUpdate.sellerId, MANAGER_ID);

    // Verify event history.
    const events =
      await salesOrderRepository.findSalesOrderEvents(orderId);

    assert.equal(events.length, 1);
    assert.equal(events[0].eventType, "CREATED");
    assert.equal(events[0].fromStatus, null);
    assert.equal(events[0].toStatus, "DRAFT");
    assert.equal(events[0].actor.id, MANAGER_ID);

    // Verify list and count queries.
    const listedOrders =
      await salesOrderRepository.findAllSalesOrders({
        where: { id: orderId },
      });

    assert.equal(listedOrders.length, 1);
    assert.equal(listedOrders[0].orderNumber, orderNumber);
    assert.equal(listedOrders[0]._count.items, 1);
    assert.equal(listedOrders[0]._count.events, 1);

    const count =
      await salesOrderRepository.countSalesOrders({
        id: orderId,
      });

    assert.equal(count, 1);

    console.log("Sales order created and verified:", orderNumber);
    console.log("Composite product-unit relation verified.");
    console.log("Order snapshots and event history verified.");
  } finally {
    if (orderId) {
      await prisma.$transaction(async (tx) => {
        await tx.salesOrderEvent.deleteMany({
          where: { orderId },
        });

        await tx.salesOrderItem.deleteMany({
          where: { orderId },
        });

        await tx.salesOrder.delete({
          where: { id: orderId },
        });
      });
    }
  }
});

// --------------------------------------------------
// ADD, UPDATE AND DELETE SALES ORDER ITEM
// --------------------------------------------------

test("adds, updates and removes sales order items without changing inventory", async () => {
  let orderId;

  const orderNumber =
    `SO-ITEM-TEST-${randomBytes(5).toString("hex").toUpperCase()}`;

  const initialBatchCount = await prisma.productBatch.count({
    where: {
      productId: PRODUCT_ID,
    },
  });

  try {
    const product =
      await salesOrderRepository.findProductForSalesOrder(
        PRODUCT_ID
      );

    const productUnit =
      await salesOrderRepository.findProductUnitForSalesOrder(
        BASE_UNIT_ID
      );

    assert.ok(product);
    assert.ok(productUnit);

    // Create an empty draft order.
    const createdOrder =
      await salesOrderRepository.runTransaction(async (tx) => {
        const order = await tx.salesOrder.create({
          data: {
            orderNumber,
            sellerId: MANAGER_ID,
            sellerNotes: "Item operation integration test",
          },
        });

        await salesOrderRepository.createSalesOrderEvent(
          {
            orderId: order.id,
            actorId: MANAGER_ID,
            eventType: "CREATED",
            fromStatus: null,
            toStatus: "DRAFT",
            notes: "Empty test order created",
          },
          tx
        );

        return order;
      });

    orderId = createdOrder.id;

    // Add an item.
    const createdItem =
      await salesOrderRepository.runTransaction(async (tx) => {
        await salesOrderRepository.lockSalesOrder(orderId, tx);
        await salesOrderRepository.lockProduct(PRODUCT_ID, tx);

        return salesOrderRepository.createSalesOrderItem(
          orderId,
          {
            productId: PRODUCT_ID,
            productUnitId: BASE_UNIT_ID,
            quantity: "3.000",

            productNameSnapshot: product.name,
            skuSnapshot: product.sku,
            unitNameSnapshot: productUnit.name,
            unitAbbreviationSnapshot:
              productUnit.abbreviation,
            unitConversionSnapshot:
              productUnit.conversionToBaseUnit.toString(),
          },
          tx
        );
      });

    assert.ok(createdItem.id);
    assert.equal(createdItem.orderId, orderId);
    assert.equal(createdItem.productId, PRODUCT_ID);
    assert.equal(createdItem.productUnitId, BASE_UNIT_ID);
    assert.equal(Number(createdItem.quantity), 3);

    // Verify item lookup functions.
    const itemById =
      await salesOrderRepository.findSalesOrderItemById(
        createdItem.id
      );

    assert.ok(itemById);
    assert.equal(itemById.id, createdItem.id);
    assert.equal(itemById.product.id, PRODUCT_ID);

    const itemByOrderAndProduct =
      await salesOrderRepository.findSalesOrderItemByOrderAndProduct(
        orderId,
        PRODUCT_ID
      );

    assert.ok(itemByOrderAndProduct);
    assert.equal(itemByOrderAndProduct.id, createdItem.id);

    const itemForOrder =
      await salesOrderRepository.findSalesOrderItemForOrder(
        orderId,
        createdItem.id
      );

    assert.ok(itemForOrder);
    assert.equal(itemForOrder.id, createdItem.id);

    // Update quantity.
    await salesOrderRepository.runTransaction(async (tx) => {
      await salesOrderRepository.lockSalesOrder(orderId, tx);

      return salesOrderRepository.updateSalesOrderItem(
        createdItem.id,
        "5.000",
        tx
      );
    });

    const updatedItem =
      await salesOrderRepository.findSalesOrderItemById(
        createdItem.id
      );

    assert.ok(updatedItem);
    assert.equal(Number(updatedItem.quantity), 5);

    // Remove item.
    await salesOrderRepository.runTransaction(async (tx) => {
      await salesOrderRepository.lockSalesOrder(orderId, tx);

      return salesOrderRepository.deleteSalesOrderItem(
        createdItem.id,
        tx
      );
    });

    const deletedItem =
      await salesOrderRepository.findSalesOrderItemById(
        createdItem.id
      );

    assert.equal(deletedItem, null);

    const remainingItems =
      await prisma.salesOrderItem.findMany({
        where: { orderId },
      });

    assert.equal(remainingItems.length, 0);

    // Add it again to verify the create function independently.
    const secondItem =
      await salesOrderRepository.runTransaction(async (tx) => {
        return salesOrderRepository.createSalesOrderItem(
          orderId,
          {
            productId: PRODUCT_ID,
            productUnitId: BASE_UNIT_ID,
            quantity: "1.000",

            productNameSnapshot: product.name,
            skuSnapshot: product.sku,
            unitNameSnapshot: productUnit.name,
            unitAbbreviationSnapshot:
              productUnit.abbreviation,
            unitConversionSnapshot:
              productUnit.conversionToBaseUnit.toString(),
          },
          tx
        );
      });

    assert.ok(secondItem.id);
    assert.equal(Number(secondItem.quantity), 1);

    // Verify inventory was never modified.
    const finalBatchCount = await prisma.productBatch.count({
      where: {
        productId: PRODUCT_ID,
      },
    });

    assert.equal(finalBatchCount, initialBatchCount);

    console.log("Sales order item created successfully.");
    console.log("Item quantity updated successfully.");
    console.log("Item deletion verified.");
    console.log("Inventory quantities remained unchanged.");
  } finally {
    if (orderId) {
      await prisma.$transaction(async (tx) => {
        await tx.salesOrderEvent.deleteMany({
          where: { orderId },
        });

        await tx.salesOrderItem.deleteMany({
          where: { orderId },
        });

        await tx.salesOrder.delete({
          where: { id: orderId },
        });
      });
    }
  }
});

// --------------------------------------------------
// UPDATE SALES ORDER NOTES
// --------------------------------------------------

test("updates seller and cashier notes through the repository", async () => {
  let orderId;

  const orderNumber =
    `SO-NOTES-TEST-${randomBytes(5).toString("hex").toUpperCase()}`;

  try {
    const createdOrder =
      await salesOrderRepository.runTransaction(async (tx) => {
        return tx.salesOrder.create({
          data: {
            orderNumber,
            sellerId: MANAGER_ID,
            sellerNotes: "Original seller notes",
          },
        });
      });

    orderId = createdOrder.id;

    await salesOrderRepository.runTransaction(async (tx) => {
      await salesOrderRepository.lockSalesOrder(orderId, tx);

      return salesOrderRepository.updateSalesOrder(
        orderId,
        {
          sellerNotes: "Updated seller notes",
          cashierNotes: "Cashier review notes",
        },
        tx
      );
    });

    const updatedOrder =
      await salesOrderRepository.findSalesOrderById(orderId);

    assert.ok(updatedOrder);
    assert.equal(updatedOrder.sellerNotes, "Updated seller notes");
    assert.equal(updatedOrder.cashierNotes, "Cashier review notes");

    console.log("Seller and cashier notes updated successfully.");
  } finally {
    if (orderId) {
      await prisma.$transaction(async (tx) => {
        await tx.salesOrderItem.deleteMany({
          where: { orderId },
        });

        await tx.salesOrderEvent.deleteMany({
          where: { orderId },
        });

        await tx.salesOrder.delete({
          where: { id: orderId },
        });
      });
    }
  }
});
