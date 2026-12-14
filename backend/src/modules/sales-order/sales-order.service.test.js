
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as salesOrderService from "./sales-order.service.js";

// Existing local test records.
// Never run these tests against production databases.
const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

const BASE_UNIT_ID =
  "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const createTestUser = async (role) => {
  const suffix = randomBytes(6).toString("hex");

  return prisma.user.create({
    data: {
      username: `sales-service-${role.toLowerCase()}-${suffix}`,
      passwordHash: "service-test-only-not-a-real-password-hash",
      role,
      isActive: true,
    },
    select: {
      id: true,
      username: true,
      role: true,
    },
  });
};

const getInventorySnapshot = async () => {
  const batches = await prisma.productBatch.findMany({
    where: {
      productId: PRODUCT_ID,
    },
    select: {
      id: true,
      remainingQuantity: true,
    },
    orderBy: {
      id: "asc",
    },
  });

  return batches.map((batch) => ({
    id: batch.id,
    remainingQuantity: batch.remainingQuantity.toString(),
  }));
};

const expectError = async (operation, expectedMessage) => {
  await assert.rejects(
    operation,
    (error) => {
      assert.match(error.message, expectedMessage);
      return true;
    }
  );
};

// --------------------------------------------------
// SALES ORDER SERVICE WORKFLOW
// --------------------------------------------------

test(
  "enforces the complete seller and cashier sales order workflow",
  async () => {
    const testUsers = [];

    let seller;
    let anotherSeller;
    let cashier;
    let anotherCashier;
    let manager;

    const createdOrderIds = [];

    try {
      // --------------------------------------------------
      // VERIFY PRODUCT FIXTURES
      // --------------------------------------------------

      const [product, productUnit] = await Promise.all([
        prisma.product.findUnique({
          where: {
            id: PRODUCT_ID,
          },
          select: {
            id: true,
            name: true,
            sku: true,
            isActive: true,
          },
        }),

        prisma.productUnit.findUnique({
          where: {
            id: BASE_UNIT_ID,
          },
          select: {
            id: true,
            productId: true,
            name: true,
            abbreviation: true,
            conversionToBaseUnit: true,
            isActive: true,
            isSellable: true,
          },
        }),
      ]);

      assert.ok(product, "Product fixture must exist.");
      assert.ok(productUnit, "Product unit fixture must exist.");

      assert.equal(product.isActive, true);
      assert.equal(productUnit.productId, PRODUCT_ID);
      assert.equal(productUnit.isActive, true);
      assert.equal(productUnit.isSellable, true);

      // --------------------------------------------------
      // CREATE TEMPORARY TEST USERS
      // --------------------------------------------------

      seller = await createTestUser("SELLER");
      testUsers.push(seller);

      anotherSeller = await createTestUser("SELLER");
      testUsers.push(anotherSeller);

      cashier = await createTestUser("CASHIER");
      testUsers.push(cashier);

      anotherCashier = await createTestUser("CASHIER");
      testUsers.push(anotherCashier);

      manager = await createTestUser("MANAGER");
      testUsers.push(manager);

      const sellerActor = {
        id: seller.id,
        role: seller.role,
      };

      const anotherSellerActor = {
        id: anotherSeller.id,
        role: anotherSeller.role,
      };

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      const anotherCashierActor = {
        id: anotherCashier.id,
        role: anotherCashier.role,
      };

      const managerActor = {
        id: manager.id,
        role: manager.role,
      };

      // Capture inventory before any order operations.
      const initialInventory = await getInventorySnapshot();

      // --------------------------------------------------
      // 1. SELLER CREATES AN ORDER
      // --------------------------------------------------

      const order = await salesOrderService.createSalesOrder(
        {
          sellerNotes: "Sales service integration test",

          items: [
            {
              productId: PRODUCT_ID,
              productUnitId: BASE_UNIT_ID,
              quantity: "2.000",
            },
          ],
        },
        sellerActor
      );

      createdOrderIds.push(order.id);

      assert.ok(order.id);
      assert.match(order.orderNumber, /^SO-\d{8}-[A-F0-9]{8}$/);
      assert.equal(order.status, "DRAFT");
      assert.equal(order.sellerId, seller.id);
      assert.equal(order.items.length, 1);

      assert.equal(Number(order.items[0].quantity), 2);
      assert.equal(
        order.items[0].productNameSnapshot,
        product.name
      );
      assert.equal(
        order.items[0].unitNameSnapshot,
        productUnit.name
      );

      console.log("Seller successfully created a draft order.");

      // --------------------------------------------------
      // 2. SELLER OWNERSHIP
      // --------------------------------------------------

      const sellerOrder =
        await salesOrderService.getSalesOrderById(
          order.id,
          sellerActor
        );

      assert.equal(sellerOrder.id, order.id);

      await expectError(
        () =>
          salesOrderService.getSalesOrderById(
            order.id,
            anotherSellerActor
          ),
        /not authorized to view this order/i
      );

      await expectError(
        () =>
          salesOrderService.submitSalesOrder(
            order.id,
            anotherSellerActor
          ),
        /not authorized to perform this action/i
      );

      console.log("Seller ownership restrictions verified.");

      // --------------------------------------------------
      // 3. ONLY SELLERS CAN CREATE ORDERS
      // --------------------------------------------------

      await expectError(
        () =>
          salesOrderService.createSalesOrder(
            {
              items: [
                {
                  productId: PRODUCT_ID,
                  productUnitId: BASE_UNIT_ID,
                  quantity: "1.000",
                },
              ],
            },
            cashierActor
          ),
        /only sellers can create sales orders/i
      );

      // --------------------------------------------------
      // 4. SELLER SUBMITS ORDER
      // --------------------------------------------------

      const submittedOrder =
        await salesOrderService.submitSalesOrder(
          order.id,
          sellerActor
        );

      assert.equal(submittedOrder.status, "SUBMITTED");
      assert.ok(submittedOrder.submittedAt);

      await expectError(
        () =>
          salesOrderService.submitSalesOrder(
            order.id,
            sellerActor
          ),
        /only draft or returned orders can be submitted/i
      );

      console.log("Seller successfully submitted the order.");

      // --------------------------------------------------
      // 5. CASHIER CLAIMS ORDER
      // --------------------------------------------------

      const claimedOrder =
        await salesOrderService.claimSalesOrder(
          order.id,
          cashierActor
        );

      assert.equal(claimedOrder.status, "IN_REVIEW");
      assert.equal(claimedOrder.cashierId, cashier.id);
      assert.ok(claimedOrder.claimedAt);

      // Another cashier cannot claim the same order.
      await expectError(
        () =>
          salesOrderService.claimSalesOrder(
            order.id,
            anotherCashierActor
          ),
        /only submitted orders can be claimed/i
      );

      console.log("Cashier successfully claimed the order.");

      // --------------------------------------------------
      // 6. CASHIER OWNERSHIP RESTRICTIONS
      // --------------------------------------------------

      await expectError(
        () =>
          salesOrderService.getSalesOrderById(
            order.id,
            anotherCashierActor
          ),
        /not authorized to view this order/i
      );

      await expectError(
        () =>
          salesOrderService.addSalesOrderItem(
            order.id,
            {
              productId: PRODUCT_ID,
              productUnitId: BASE_UNIT_ID,
              quantity: "1.000",
            },
            anotherCashierActor
          ),
        /not authorized to modify this sales order/i
      );

      await expectError(
        () =>
          salesOrderService.returnSalesOrderToSeller(
            order.id,
            "Wrong cashier",
            anotherCashierActor
          ),
        /only the assigned cashier can perform this action/i
      );

      await expectError(
        () =>
          salesOrderService.cancelSalesOrder(
            order.id,
            "Wrong cashier",
            anotherCashierActor
          ),
        /not authorized to cancel this sales order/i
      );

      console.log("Cashier assignment restrictions verified.");

      // --------------------------------------------------
      // 7. SELLER CANNOT EDIT WHILE CASHIER REVIEWS
      // --------------------------------------------------

      await expectError(
        () =>
          salesOrderService.addSalesOrderItem(
            order.id,
            {
              productId: PRODUCT_ID,
              productUnitId: BASE_UNIT_ID,
              quantity: "1.000",
            },
            sellerActor
          ),
        /not authorized to modify this sales order/i
      );

      // --------------------------------------------------
      // 8. ASSIGNED CASHIER CAN EDIT ORDER
      // --------------------------------------------------

      // Adding the same product with the same unit
      // should increase the existing item quantity.
      const updatedOrder =
        await salesOrderService.addSalesOrderItem(
          order.id,
          {
            productId: PRODUCT_ID,
            productUnitId: BASE_UNIT_ID,
            quantity: "1.000",
          },
          cashierActor
        );

      assert.equal(updatedOrder.items.length, 1);
      assert.equal(Number(updatedOrder.items[0].quantity), 3);

      const itemId = updatedOrder.items[0].id;

      const quantityUpdatedOrder =
        await salesOrderService.updateSalesOrderItem(
          order.id,
          itemId,
          "4.000",
          cashierActor
        );

      assert.equal(
        Number(quantityUpdatedOrder.items[0].quantity),
        4
      );

      // Cashier can update cashier notes.
      const notesUpdatedOrder =
        await salesOrderService.updateSalesOrderNotes(
          order.id,
          {
            cashierNotes: "Please verify the requested quantity.",
          },
          cashierActor
        );

      assert.equal(
        notesUpdatedOrder.cashierNotes,
        "Please verify the requested quantity."
      );

      // Cashier cannot change seller notes.
      await expectError(
        () =>
          salesOrderService.updateSalesOrderNotes(
            order.id,
            {
              sellerNotes: "Unauthorized seller note change",
            },
            cashierActor
          ),
        /cashiers cannot modify seller notes/i
      );

      console.log("Assigned cashier can edit items and notes.");

      // --------------------------------------------------
      // 9. CASHIER RETURNS ORDER TO SELLER
      // --------------------------------------------------

      const returnedOrder =
        await salesOrderService.returnSalesOrderToSeller(
          order.id,
          "Please confirm the requested quantity.",
          cashierActor
        );

      assert.equal(
        returnedOrder.status,
        "RETURNED_TO_SELLER"
      );

      assert.equal(returnedOrder.cashierId, null);
      assert.ok(returnedOrder.returnedAt);

      // Previous cashier no longer owns the order.
      await expectError(
        () =>
          salesOrderService.addSalesOrderItem(
            order.id,
            {
              productId: PRODUCT_ID,
              productUnitId: BASE_UNIT_ID,
              quantity: "1.000",
            },
            cashierActor
          ),
        /not authorized to modify this sales order/i
      );

      console.log("Cashier successfully returned the order.");

      // --------------------------------------------------
      // 10. SELLER EDITS AND RESUBMITS
      // --------------------------------------------------

      const sellerUpdatedOrder =
        await salesOrderService.updateSalesOrderItem(
          order.id,
          itemId,
          "5.000",
          sellerActor
        );

      assert.equal(
        sellerUpdatedOrder.status,
        "RETURNED_TO_SELLER"
      );

      assert.equal(
        Number(sellerUpdatedOrder.items[0].quantity),
        5
      );

      const sellerNotesUpdated =
        await salesOrderService.updateSalesOrderNotes(
          order.id,
          {
            sellerNotes: "Quantity confirmed by seller.",
          },
          sellerActor
        );

      assert.equal(
        sellerNotesUpdated.sellerNotes,
        "Quantity confirmed by seller."
      );

      const resubmittedOrder =
        await salesOrderService.submitSalesOrder(
          order.id,
          sellerActor
        );

      assert.equal(resubmittedOrder.status, "SUBMITTED");

      console.log("Seller edited and resubmitted the order.");

      // --------------------------------------------------
      // 11. ANOTHER CASHIER CAN CLAIM AFTER RESUBMISSION
      // --------------------------------------------------

      const secondClaim =
        await salesOrderService.claimSalesOrder(
          order.id,
          anotherCashierActor
        );

      assert.equal(secondClaim.status, "IN_REVIEW");
      assert.equal(secondClaim.cashierId, anotherCashier.id);

      // The previous cashier cannot edit it anymore.
      await expectError(
        () =>
          salesOrderService.updateSalesOrderItem(
            order.id,
            itemId,
            "6.000",
            cashierActor
          ),
        /not authorized to modify this sales order/i
      );

      // --------------------------------------------------
      // 12. ASSIGNED CASHIER CANCELS ORDER
      // --------------------------------------------------

      const cancelledOrder =
        await salesOrderService.cancelSalesOrder(
          order.id,
          "Customer no longer needs the order.",
          anotherCashierActor
        );

      assert.equal(cancelledOrder.status, "CANCELLED");
      assert.ok(cancelledOrder.cancelledAt);

      await expectError(
        () =>
          salesOrderService.updateSalesOrderItem(
            order.id,
            itemId,
            "6.000",
            sellerActor
          ),
        /can no longer be modified/i
      );

      await expectError(
        () =>
          salesOrderService.cancelSalesOrder(
            order.id,
            "Duplicate cancellation",
            managerActor
          ),
        /already been completed or cancelled/i
      );

      console.log("Assigned cashier cancellation verified.");

      // --------------------------------------------------
      // 13. MANAGER CAN CANCEL A SUBMITTED ORDER
      // --------------------------------------------------

      const managerOrder =
        await salesOrderService.createSalesOrder(
          {
            items: [
              {
                productId: PRODUCT_ID,
                productUnitId: BASE_UNIT_ID,
                quantity: "1.000",
              },
            ],
          },
          sellerActor
        );

      createdOrderIds.push(managerOrder.id);

      await salesOrderService.submitSalesOrder(
        managerOrder.id,
        sellerActor
      );

      const managerCancelledOrder =
        await salesOrderService.cancelSalesOrder(
          managerOrder.id,
          "Manager cancellation test.",
          managerActor
        );

      assert.equal(
        managerCancelledOrder.status,
        "CANCELLED"
      );

      console.log("Manager cancellation permission verified.");

      // --------------------------------------------------
      // 14. SELLER CAN CANCEL THEIR OWN DRAFT
      // --------------------------------------------------

      const sellerDraft =
        await salesOrderService.createSalesOrder(
          {
            items: [
              {
                productId: PRODUCT_ID,
                productUnitId: BASE_UNIT_ID,
                quantity: "1.000",
              },
            ],
          },
          sellerActor
        );

      createdOrderIds.push(sellerDraft.id);

      const sellerCancelledOrder =
        await salesOrderService.cancelSalesOrder(
          sellerDraft.id,
          "Seller cancellation test.",
          sellerActor
        );

      assert.equal(
        sellerCancelledOrder.status,
        "CANCELLED"
      );

      // Another seller cannot cancel someone else's draft.
      const anotherSellerDraft =
        await salesOrderService.createSalesOrder(
          {
            items: [
              {
                productId: PRODUCT_ID,
                productUnitId: BASE_UNIT_ID,
                quantity: "1.000",
              },
            ],
          },
          sellerActor
        );

      createdOrderIds.push(anotherSellerDraft.id);

      await expectError(
        () =>
          salesOrderService.cancelSalesOrder(
            anotherSellerDraft.id,
            "Unauthorized cancellation",
            anotherSellerActor
          ),
        /not authorized to cancel this sales order/i
      );

      console.log("Seller cancellation permissions verified.");

      // --------------------------------------------------
      // 15. ROLE-BASED ORDER LIST VISIBILITY
      // --------------------------------------------------

      const sellerOrders =
        await salesOrderService.getAllSalesOrders(
          sellerActor
        );

      assert.ok(
        sellerOrders.orders.every(
          (item) => item.sellerId === seller.id
        )
      );

      const anotherSellerOrders =
        await salesOrderService.getAllSalesOrders(
          anotherSellerActor
        );

      assert.ok(
        anotherSellerOrders.orders.every(
          (item) => item.sellerId === anotherSeller.id
        )
      );

      const managerOrders =
        await salesOrderService.getAllSalesOrders(
          managerActor
        );

      assert.ok(
        managerOrders.orders.length >= createdOrderIds.length
      );

      console.log("Role-based order list visibility verified.");

      // --------------------------------------------------
      // 16. EVENT HISTORY
      // --------------------------------------------------

      const events = await prisma.salesOrderEvent.findMany({
        where: {
          orderId: order.id,
        },
        orderBy: {
          createdAt: "asc",
        },
      });

      const eventTypes = events.map(
        (event) => event.eventType
      );

      for (const expectedEvent of [
        "CREATED",
        "SUBMITTED",
        "CLAIMED",
        "ITEM_UPDATED",
        "RETURNED_TO_SELLER",
        "SUBMITTED",
        "CLAIMED",
        "CANCELLED",
      ]) {
        assert.ok(
          eventTypes.includes(expectedEvent),
          `Expected event ${expectedEvent} to be recorded.`
        );
      }

      // --------------------------------------------------
      // 17. INVENTORY MUST REMAIN UNCHANGED
      // --------------------------------------------------

      const finalInventory = await getInventorySnapshot();

      assert.deepEqual(finalInventory, initialInventory);

      console.log("Sales order event history verified.");
      console.log("Inventory quantities remained unchanged.");
    } finally {
      // --------------------------------------------------
      // CLEANUP
      // --------------------------------------------------

      if (createdOrderIds.length > 0) {
        await prisma.$transaction(async (tx) => {
          await tx.salesOrderEvent.deleteMany({
            where: {
              orderId: {
                in: createdOrderIds,
              },
            },
          });

          await tx.salesOrderItem.deleteMany({
            where: {
              orderId: {
                in: createdOrderIds,
              },
            },
          });

          await tx.salesOrder.deleteMany({
            where: {
              id: {
                in: createdOrderIds,
              },
            },
          });
        });
      }

      if (testUsers.length > 0) {
        await prisma.user.deleteMany({
          where: {
            id: {
              in: testUsers.map((user) => user.id),
            },
          },
        });
      }
    }
  }
);
