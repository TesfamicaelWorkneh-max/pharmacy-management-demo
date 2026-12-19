
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as stockReceiptService from "./stock-receipt.service.js";

const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

const BASE_UNIT_ID =
  "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

const PURCHASE_UNIT_ID =
  "c69673cb-c389-41b2-802c-c5736f9c3e5b";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const suffix = () =>
  randomBytes(5).toString("hex").toUpperCase();

const createTestSupplier = async () => {
  return prisma.supplier.create({
    data: {
      name: `PAYMENT-TEST-${suffix()}`,
      phone: "+251911234567",
    },
  });
};

const createPostedReceipt = async () => {
  const supplier = await createTestSupplier();

  // Step 1: Create a purchase request.
  const receipt = await stockReceiptService.createStockReceipt(
    {
      supplierId: supplier.id,
      items: [
        {
          productId: PRODUCT_ID,
          requestedQuantity: "2.000",
          purchaseUnitId: PURCHASE_UNIT_ID,
          notes: "Supplier payment integration test",
        },
      ],
    },
    MANAGER_ID
  );

  // Step 2: Record the actual delivery.
  await stockReceiptService.updateStockReceipt(receipt.id, {
    supplierInvoiceNumber: `INV-${suffix()}`,
    receivedAt: new Date(),
    vatAmount: "10.00",
    transportationCost: "5.00",
    otherCharges: "0.00",
    discountAmount: "0.00",
    items: [
      {
        productId: PRODUCT_ID,
        requestedQuantity: "2.000",
        purchaseUnitId: PURCHASE_UNIT_ID,
        receivedQuantity: "2.000",
        batchNumber: `PAYMENT-BATCH-${suffix()}`,
        purchasePricePerPurchaseUnit: "100.00",
        expiryDate: new Date("2028-12-31T00:00:00.000Z"),
        notes: "Supplier payment integration test",
        unitPrices: [
          {
            productUnitId: BASE_UNIT_ID,
            sellingPrice: "2.50",
          },
        ],
      },
    ],
  });

  // Step 3: Post the completed delivery.
  await stockReceiptService.postStockReceipt(
    receipt.id,
    MANAGER_ID
  );

  return {
    supplierId: supplier.id,
    receiptId: receipt.id,
  };
};

const cleanupReceipt = async (receiptId, supplierId) => {
  if (receiptId) {
    const items = await prisma.stockReceiptItem.findMany({
      where: { receiptId },
      select: { id: true },
    });

    const itemIds = items.map((item) => item.id);

    const batches = await prisma.productBatch.findMany({
      where: {
        stockReceiptItemId: { in: itemIds },
      },
      select: { id: true },
    });

    const batchIds = batches.map((batch) => batch.id);

    // Payments must be deleted before their receipt.
    await prisma.supplierPayment.deleteMany({
      where: { receiptId },
    });

    if (batchIds.length > 0) {
      await prisma.stockMovement.deleteMany({
        where: {
          productBatchId: { in: batchIds },
        },
      });

      await prisma.batchUnitPrice.deleteMany({
        where: {
          productBatchId: { in: batchIds },
        },
      });

      await prisma.productBatch.deleteMany({
        where: {
          id: { in: batchIds },
        },
      });
    }

    if (itemIds.length > 0) {
      await prisma.stockReceiptItemUnitPrice.deleteMany({
        where: {
          receiptItemId: { in: itemIds },
        },
      });

      await prisma.stockReceiptItem.deleteMany({
        where: {
          id: { in: itemIds },
        },
      });
    }

    await prisma.stockReceipt.deleteMany({
      where: { id: receiptId },
    });
  }

  if (supplierId) {
    await prisma.supplier.deleteMany({
      where: { id: supplierId },
    });
  }
};

const recordPayment = (receiptId, amount, method = "CASH", extra = {}) =>
  stockReceiptService.recordSupplierPayment(
    receiptId,
    {
      amount,
      method,
      ...extra,
    },
    MANAGER_ID
  );

// --------------------------------------------------
// PARTIAL PAYMENT
// --------------------------------------------------

test("records a partial supplier payment and calculates outstanding balance", async () => {
  let receiptId;
  let supplierId;

  try {
    const fixture = await createPostedReceipt();

    receiptId = fixture.receiptId;
    supplierId = fixture.supplierId;

    const result = await recordPayment(
      receiptId,
      "50.00",
      "CBE",
      {
        referenceNumber: "CBE-TEST-001",
        notes: "First partial payment",
      }
    );

    assert.equal(result.payment.amount.toString(), "50");
    assert.equal(result.payment.method, "CBE");
    assert.equal(result.payment.referenceNumber, "CBE-TEST-001");
    assert.equal(result.payment.recordedById, MANAGER_ID);

    assert.equal(result.summary.invoiceTotal, "215.00");
    assert.equal(result.summary.paidAmount, "50.00");
    assert.equal(result.summary.outstandingAmount, "165.00");
    assert.equal(result.summary.paymentStatus, "PARTIALLY_PAID");
    assert.equal(result.paymentCount, 1);
  } finally {
    await cleanupReceipt(receiptId, supplierId);
  }
});

// --------------------------------------------------
// UNPAID RECEIPT
// --------------------------------------------------

test("rejects supplier payments on a draft receipt", async () => {
  let receiptId;
  let supplierId;

  try {
    supplierId = (await createTestSupplier()).id;

    const supplier = await prisma.supplier.findUniqueOrThrow({
      where: { id: supplierId },
    });

    const receipt = await stockReceiptService.createStockReceipt(
      {
        supplierId: supplier.id,
        items: [
          {
            productId: PRODUCT_ID,
            requestedQuantity: "2.000",
            purchaseUnitId: PURCHASE_UNIT_ID,
            notes: "Draft supplier payment test",
          },
        ],
      },
      MANAGER_ID
    );

    receiptId = receipt.id;

    await assert.rejects(
      recordPayment(receiptId, "50.00"),
      (error) => {
        assert.equal(error.statusCode, 409);
        assert.equal(
          error.message,
          "Payments can only be recorded for posted stock receipts."
        );
        return true;
      }
    );

    const paymentCount = await prisma.supplierPayment.count({
      where: { receiptId },
    });

    assert.equal(paymentCount, 0);
  } finally {
    await cleanupReceipt(receiptId, supplierId);
  }
});

// --------------------------------------------------
// OVERPAYMENT
// --------------------------------------------------

test("rejects a payment greater than the outstanding balance", async () => {
  let receiptId;
  let supplierId;

  try {
    const fixture = await createPostedReceipt();

    receiptId = fixture.receiptId;
    supplierId = fixture.supplierId;

    await recordPayment(receiptId, "50.00");

    await assert.rejects(
      recordPayment(receiptId, "165.01"),
      (error) => {
        assert.equal(error.statusCode, 400);
        assert.equal(
          error.message,
          "Payment exceeds the outstanding balance of 165.00 ETB."
        );
        return true;
      }
    );

    const totals = await prisma.supplierPayment.aggregate({
      where: { receiptId },
      _sum: { amount: true },
      _count: { _all: true },
    });

    assert.equal(totals._sum.amount.toString(), "50");
    assert.equal(totals._count._all, 1);
  } finally {
    await cleanupReceipt(receiptId, supplierId);
  }
});

// --------------------------------------------------
// FULL PAYMENT
// --------------------------------------------------

test("marks a supplier invoice as fully paid and rejects additional payments", async () => {
  let receiptId;
  let supplierId;

  try {
    const fixture = await createPostedReceipt();

    receiptId = fixture.receiptId;
    supplierId = fixture.supplierId;

    await recordPayment(receiptId, "50.00", "CASH");

    const finalPayment = await recordPayment(
      receiptId,
      "165.00",
      "TELEBIRR"
    );

    assert.equal(finalPayment.summary.invoiceTotal, "215.00");
    assert.equal(finalPayment.summary.paidAmount, "215.00");
    assert.equal(finalPayment.summary.outstandingAmount, "0.00");
    assert.equal(finalPayment.summary.paymentStatus, "PAID");
    assert.equal(finalPayment.paymentCount, 2);

    await assert.rejects(
      recordPayment(receiptId, "1.00"),
      (error) => {
        assert.equal(error.statusCode, 409);
        assert.equal(
          error.message,
          "This supplier invoice has already been fully paid."
        );
        return true;
      }
    );

    const paymentCount = await prisma.supplierPayment.count({
      where: { receiptId },
    });

    assert.equal(paymentCount, 2);
  } finally {
    await cleanupReceipt(receiptId, supplierId);
  }
});

// --------------------------------------------------
// PAYMENT HISTORY
// --------------------------------------------------

test("returns supplier payment history and correct summary", async () => {
  let receiptId;
  let supplierId;

  try {
    const fixture = await createPostedReceipt();

    receiptId = fixture.receiptId;
    supplierId = fixture.supplierId;

    await recordPayment(receiptId, "50.00", "CASH", {
      paidAt: new Date("2026-12-12T08:00:00.000Z"),
    });

    await recordPayment(receiptId, "25.00", "CBE", {
      paidAt: new Date("2026-12-13T08:00:00.000Z"),
    });

    const history =
      await stockReceiptService.getSupplierPayments(receiptId);

    assert.equal(history.receiptId, receiptId);
    assert.ok(history.receiptNumber);
    assert.ok(history.supplierName);

    assert.equal(history.invoiceTotal, "215.00");
    assert.equal(history.paidAmount, "75.00");
    assert.equal(history.outstandingAmount, "140.00");
    assert.equal(history.paymentStatus, "PARTIALLY_PAID");
    assert.equal(history.paymentCount, 2);

    assert.equal(history.payments.length, 2);
    assert.equal(history.payments[0].method, "CBE");
    assert.equal(history.payments[1].method, "CASH");

    assert.equal(
      history.payments[0].recordedBy.id,
      MANAGER_ID
    );
  } finally {
    await cleanupReceipt(receiptId, supplierId);
  }
});

// --------------------------------------------------
// MISSING RECEIPT
// --------------------------------------------------

test("returns 404 when recording payment for a missing receipt", async () => {
  const missingId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

  await assert.rejects(
    recordPayment(missingId, "50.00"),
    (error) => {
      assert.equal(error.statusCode, 404);
      assert.equal(error.message, "Stock receipt not found.");
      return true;
    }
  );
});

test("returns 404 when requesting payments for a missing receipt", async () => {
  const missingId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

  await assert.rejects(
    stockReceiptService.getSupplierPayments(missingId),
    (error) => {
      assert.equal(error.statusCode, 404);
      assert.equal(error.message, "Stock receipt not found.");
      return true;
    }
  );
});

// --------------------------------------------------
// CONCURRENT OVERPAYMENT
// --------------------------------------------------

test("prevents concurrent supplier payments from exceeding the invoice total", async () => {
  let receiptId;
  let supplierId;

  try {
    const fixture = await createPostedReceipt();

    receiptId = fixture.receiptId;
    supplierId = fixture.supplierId;

    const results = await Promise.allSettled([
      recordPayment(receiptId, "150.00", "CASH"),
      recordPayment(receiptId, "150.00", "CBE"),
    ]);

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    );

    const failed = results.filter(
      (result) => result.status === "rejected"
    );

    assert.equal(successful.length, 1);
    assert.equal(failed.length, 1);

    assert.equal(
      failed[0].reason.statusCode,
      400
    );

    assert.equal(
      failed[0].reason.message,
      "Payment exceeds the outstanding balance of 65.00 ETB."
    );

    const totals = await prisma.supplierPayment.aggregate({
      where: { receiptId },
      _sum: { amount: true },
      _count: { _all: true },
    });

    assert.equal(totals._sum.amount.toString(), "150");
    assert.equal(totals._count._all, 1);

    const history =
      await stockReceiptService.getSupplierPayments(receiptId);

    assert.equal(history.paidAmount, "150.00");
    assert.equal(history.outstandingAmount, "65.00");
    assert.equal(history.paymentStatus, "PARTIALLY_PAID");

    console.log("Concurrent payment guard successfully verified.");
  } finally {
    await cleanupReceipt(receiptId, supplierId);
  }
});
