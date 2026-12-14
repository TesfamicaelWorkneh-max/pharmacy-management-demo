
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";

import * as salesOrderService from "../sales-order/sales-order.service.js";
import * as checkoutService from "../checkout/checkout.service.js";
import * as paymentService from "../payment/payment.service.js";
import * as returnsService from "../returns/returns.service.js";

import * as reportsService from "./reports.service.js";

// --------------------------------------------------
// LOCAL TEST FIXTURES
// NEVER RUN AGAINST A PRODUCTION DATABASE.
// --------------------------------------------------

const PRODUCT_ID = "d821c076-7aec-4ac4-a0bc-1693f31e2737";
const BASE_UNIT_ID = "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

const createTestUser = async (role) => {
  const suffix = randomBytes(6).toString("hex");

  return prisma.user.create({
    data: {
      username: `reports-${role.toLowerCase()}-${suffix}`,
      passwordHash: "reports-test-only-not-a-real-password-hash",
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

const getAddisAbabaDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return new Date(
    `${values.year}-${values.month}-${values.day}T00:00:00.000Z`
  );
};

const createTestBatch = async ({
  quantity = "10.000",
  purchasePrice = "4.000000",
  sellingPrice = "10.00",
} = {}) => {
  const suffix = randomBytes(5).toString("hex");
  const today = getAddisAbabaDate();

  const batch = await prisma.productBatch.create({
    data: {
      productId: PRODUCT_ID,
      batchNumber: `REPORTS-TEST-${suffix}`,
      status: "ACTIVE",
      purchasePrice,
      sellingPrice,
      quantityReceived: quantity,
      remainingQuantity: quantity,
      expiryDate: new Date(
        today.getTime() + 30 * 24 * 60 * 60 * 1000
      ),
      receivedAt: new Date(),
    },
    select: {
      id: true,
      batchNumber: true,
    },
  });

  await prisma.batchUnitPrice.create({
    data: {
      productBatchId: batch.id,
      productId: PRODUCT_ID,
      productUnitId: BASE_UNIT_ID,
      sellingPrice,
    },
  });

  return batch;
};

const createCompletedSale = async () => {
  const fixture = {
    users: [],
    batches: [],
    orders: [],
    sale: null,
    payment: null,
    saleReturn: null,
  };

  try {
    fixture.seller = await createTestUser("SELLER");
    fixture.users.push(fixture.seller);

    fixture.cashier = await createTestUser("CASHIER");
    fixture.users.push(fixture.cashier);

    fixture.manager = await createTestUser("MANAGER");
    fixture.users.push(fixture.manager);

    fixture.cashierActor = {
      id: fixture.cashier.id,
      role: fixture.cashier.role,
    };

    fixture.managerActor = {
      id: fixture.manager.id,
      role: fixture.manager.role,
    };

    const batch = await createTestBatch();

    fixture.batches.push(batch);

    const sellerActor = {
      id: fixture.seller.id,
      role: fixture.seller.role,
    };

    const order = await salesOrderService.createSalesOrder(
      {
        sellerNotes: "Reports integration test",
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

    fixture.orders.push(order);

    await salesOrderService.submitSalesOrder(
      order.id,
      sellerActor
    );

    await salesOrderService.claimSalesOrder(
      order.id,
      fixture.cashierActor
    );

    const quote = await checkoutService.getCheckoutQuote(
      order.id,
      fixture.cashierActor
    );

    fixture.payment = await paymentService.createPayment(
      order.id,
      {
        amount: quote.totalAmount,
        method: "CASH",
        quoteFingerprint: quote.quoteFingerprint,
      },
      fixture.cashierActor
    );

    await paymentService.confirmPayment(
      order.id,
      fixture.payment.id,
      fixture.cashierActor
    );

    fixture.sale = await checkoutService.finalizeCheckout(
      order.id,
      fixture.cashierActor
    );

    fixture.batchId = batch.id;
    fixture.allocation = fixture.sale.items[0].batchAllocations[0];

    return fixture;
  } catch (error) {
    await cleanup(fixture);
    throw error;
  }
};

// --------------------------------------------------
// CLEANUP
// --------------------------------------------------

const cleanup = async (fixture) => {
  const orderIds = (fixture.orders || []).map(
    (order) => order.id
  );

  const saleIds = fixture.sale?.id
    ? [fixture.sale.id]
    : [];

  const originalBatchIds = (fixture.batches || []).map(
    (batch) => batch.id
  );

  const userIds = (fixture.users || []).map(
    (user) => user.id
  );

  await prisma.$transaction(async (tx) => {
    const saleReturns = saleIds.length
      ? await tx.saleReturn.findMany({
          where: {
            saleId: { in: saleIds },
          },
          select: {
            id: true,
            items: {
              select: {
                id: true,
                returnBatchId: true,
              },
            },
          },
        })
      : [];

    const returnIds = saleReturns.map(
      (record) => record.id
    );

    const returnItemIds = saleReturns.flatMap(
      (record) => record.items.map((item) => item.id)
    );

    const returnBatchIds = saleReturns.flatMap(
      (record) =>
        record.items
          .map((item) => item.returnBatchId)
          .filter(Boolean)
    );

    const allBatchIds = [
      ...new Set([
        ...originalBatchIds,
        ...returnBatchIds,
      ]),
    ];

    if (returnIds.length) {
      await tx.returnRefund.deleteMany({
        where: {
          returnId: { in: returnIds },
        },
      });
    }

    if (allBatchIds.length) {
      await tx.stockMovement.deleteMany({
        where: {
          productBatchId: { in: allBatchIds },
        },
      });
    }

    if (returnItemIds.length) {
      await tx.stockMovement.deleteMany({
        where: {
          referenceType: "SALE_RETURN_ITEM",
          referenceId: { in: returnItemIds },
        },
      });

      await tx.saleReturnItem.deleteMany({
        where: {
          id: { in: returnItemIds },
        },
      });
    }

    if (returnIds.length) {
      await tx.saleReturn.deleteMany({
        where: {
          id: { in: returnIds },
        },
      });
    }

    const saleItems = saleIds.length
      ? await tx.saleItem.findMany({
          where: {
            saleId: { in: saleIds },
          },
          select: {
            id: true,
          },
        })
      : [];

    const saleItemIds = saleItems.map(
      (item) => item.id
    );

    const allocations = saleItemIds.length
      ? await tx.saleItemBatchAllocation.findMany({
          where: {
            saleItemId: { in: saleItemIds },
          },
          select: {
            id: true,
          },
        })
      : [];

    const allocationIds = allocations.map(
      (allocation) => allocation.id
    );

    if (allocationIds.length) {
      await tx.stockMovement.deleteMany({
        where: {
          referenceType: "SALE_ITEM_BATCH_ALLOCATION",
          referenceId: { in: allocationIds },
        },
      });

      await tx.saleItemBatchAllocation.deleteMany({
        where: {
          id: { in: allocationIds },
        },
      });
    }

    if (orderIds.length) {
      await tx.payment.deleteMany({
        where: {
          salesOrderId: { in: orderIds },
        },
      });
    }

    if (saleIds.length) {
      await tx.saleItem.deleteMany({
        where: {
          saleId: { in: saleIds },
        },
      });

      await tx.sale.deleteMany({
        where: {
          id: { in: saleIds },
        },
      });
    }

    if (orderIds.length) {
      await tx.salesOrderEvent.deleteMany({
        where: {
          orderId: { in: orderIds },
        },
      });

      await tx.salesOrderItem.deleteMany({
        where: {
          orderId: { in: orderIds },
        },
      });

      await tx.salesOrder.deleteMany({
        where: {
          id: { in: orderIds },
        },
      });
    }

    if (allBatchIds.length) {
      await tx.batchUnitPrice.deleteMany({
        where: {
          productBatchId: { in: allBatchIds },
        },
      });

      await tx.productBatch.deleteMany({
        where: {
          id: { in: allBatchIds },
        },
      });
    }

    if (userIds.length) {
      await tx.user.deleteMany({
        where: {
          id: { in: userIds },
        },
      });
    }
  });
};

const withFixture = async (callback) => {
  const fixture = await createCompletedSale();

  try {
    await callback(fixture);
  } finally {
    await cleanup(fixture);
  }
};

// --------------------------------------------------
// REPORT DATE RANGE
// --------------------------------------------------

const getReportDateRange = () => {
  const startDate = new Date();
  startDate.setUTCDate(startDate.getUTCDate() - 2);

  const endDate = new Date();
  endDate.setUTCDate(endDate.getUTCDate() + 2);

  return {
    startDate,
    endDate,
  };
};

// --------------------------------------------------
// RETURN HELPERS
// --------------------------------------------------

const createAndApproveReturn = async (
  fixture,
  disposition = "RESTOCK"
) => {
  const saleReturn = await returnsService.createSaleReturn(
    fixture.sale.id,
    {
      reason: "Reports integration test return",
      notes: "Reports integration test",
      items: [
        {
          allocationId: fixture.allocation.id,
          quantity: "1.000",
          itemCondition:
            disposition === "RESTOCK" ? "SEALED" : "OPENED",
        },
      ],
    },
    fixture.cashierActor
  );

  const approved = await returnsService.approveSaleReturn(
    saleReturn.id,
    {
      reviewNotes: "Approved for reports test",
      items: saleReturn.items.map((item) => ({
        returnItemId: item.id,
        approvedQuantity: "1.000",
        disposition,
      })),
    },
    fixture.managerActor
  );

  fixture.saleReturn = approved;

  return approved;
};

// --------------------------------------------------
// OVERVIEW
// --------------------------------------------------

test(
  "overview reports completed sales and payment totals",
  async () => {
    await withFixture(async (fixture) => {
      const result = await reportsService.getOverview(
        getReportDateRange()
      );

      assert.ok(result.sales.saleCount >= 1);

      assert.ok(
        Number(result.sales.grossSales) >=
          Number(fixture.sale.totalAmount)
      );

      assert.ok(
        Object.hasOwn(result.payments.byMethod, "CASH")
      );

      assert.ok(
        Number(result.payments.byMethod.CASH.amount) > 0
      );

      assert.ok(
        result.payments.byMethod.CASH.count >= 1
      );

      assert.equal(
        result.period.timeZone,
        "Africa/Addis_Ababa"
      );
    });
  }
);

// --------------------------------------------------
// APPROVED RETURNS AND RESTOCK COST RECOVERY
// --------------------------------------------------

test(
  "overview includes approved returns and restocked cost recovery",
  async () => {
    await withFixture(async (fixture) => {
      const approved = await createAndApproveReturn(
        fixture,
        "RESTOCK"
      );

      const result = await reportsService.getOverview(
        getReportDateRange()
      );

      assert.ok(result.returnActivity.returnCount >= 1);

      assert.ok(
        Number(result.sales.approvedReturns) >=
          Number(approved.refundAmount)
      );

      assert.ok(
        Number(result.sales.restockedCostRecovery) >=
          Number(approved.items[0].costAmount)
      );
    });
  }
);

// --------------------------------------------------
// QUARANTINE AND WRITE-OFF COSTS
// --------------------------------------------------

test(
  "return activity reports quarantine costs separately",
  async () => {
    await withFixture(async (fixture) => {
      const approved = await createAndApproveReturn(
        fixture,
        "QUARANTINE"
      );

      const result = await reportsService.getOverview(
        getReportDateRange()
      );

      assert.ok(
        Number(result.returnActivity.quarantinedCost) >=
          Number(approved.items[0].costAmount)
      );
    });
  }
);

test(
  "return activity reports write-off costs separately",
  async () => {
    await withFixture(async (fixture) => {
      const approved = await createAndApproveReturn(
        fixture,
        "WRITE_OFF"
      );

      const result = await reportsService.getOverview(
        getReportDateRange()
      );

      assert.ok(
        Number(result.returnActivity.writtenOffCost) >=
          Number(approved.items[0].costAmount)
      );
    });
  }
);

// --------------------------------------------------
// ACTUAL REFUND PAYOUTS
// --------------------------------------------------

test(
  "overview reports actual refund payouts separately from approved returns",
  async () => {
    await withFixture(async (fixture) => {
      const approved = await createAndApproveReturn(
        fixture,
        "RESTOCK"
      );

      const before = await reportsService.getOverview(
        getReportDateRange()
      );

      await returnsService.recordRefundPayout(
        approved.id,
        {
          method: "CASH",
          amount: "4.00",
          notes: "Reports payout test",
        },
        fixture.cashierActor
      );

      const after = await reportsService.getOverview(
        getReportDateRange()
      );

      const previousCash = before.refundPayouts.byMethod.CASH || {
        count: 0,
        amount: "0.00",
      };

      const currentCash = after.refundPayouts.byMethod.CASH || {
        count: 0,
        amount: "0.00",
      };

      assert.equal(
        currentCash.count - previousCash.count,
        1
      );

      assert.equal(
        Number(currentCash.amount) -
          Number(previousCash.amount),
        4
      );
    });
  }
);

// --------------------------------------------------
// PROFIT TREND
// --------------------------------------------------

test(
  "profit trend groups completed sales by Addis Ababa business day",
  async () => {
    await withFixture(async () => {
      const result = await reportsService.getProfitTrend({
        ...getReportDateRange(),
        period: "day",
      });

      assert.equal(result.period, "day");

      assert.equal(
        result.timeZone,
        "Africa/Addis_Ababa"
      );

      assert.ok(Array.isArray(result.results));

      assert.ok(
        result.results.some(
          (item) => Number(item.saleCount) >= 1
        )
      );
    });
  }
);

test(
  "profit trend supports monthly grouping",
  async () => {
    await withFixture(async () => {
      const result = await reportsService.getProfitTrend({
        ...getReportDateRange(),
        period: "month",
      });

      assert.equal(result.period, "month");
      assert.ok(Array.isArray(result.results));
    });
  }
);

test(
  "profit trend rejects unsupported grouping periods",
  async () => {
    await assert.rejects(
      () =>
        reportsService.getProfitTrend({
          ...getReportDateRange(),
          period: "hour",
        }),
      /period must be day, week, month, or year/i
    );
  }
);

// --------------------------------------------------
// SALES REPORT
// --------------------------------------------------

test(
  "sales report returns completed sales with financial details",
  async () => {
    await withFixture(async (fixture) => {
      const result = await reportsService.getSalesReport({
        ...getReportDateRange(),
        page: 1,
        limit: 20,
      });

      assert.ok(result.pagination.total >= 1);

      const sale = result.results.find(
        (item) => item.id === fixture.sale.id
      );

      assert.ok(sale);

      assert.equal(
        sale.saleNumber,
        fixture.sale.saleNumber
      );

      assert.equal(
        sale.totalAmount.toString(),
        fixture.sale.totalAmount.toString()
      );

      assert.equal(sale.itemCount, 1);
    });
  }
);

test(
  "sales report includes the start boundary and excludes the end boundary",
  async () => {
    await withFixture(async (fixture) => {
      const startDate = new Date("2026-12-12T00:00:00.000Z");
      const endDate = new Date("2026-12-13T00:00:00.000Z");

      const getReport = () =>
        reportsService.getSalesReport({
          startDate,
          endDate,
          page: 1,
          limit: 100,
        });

      // CASE 1: Exactly at startDate — MUST be included.
      await prisma.sale.update({
        where: { id: fixture.sale.id },
        data: { soldAt: startDate },
      });

      let result = await getReport();

      assert.ok(
        result.results.some(
          (sale) => sale.id === fixture.sale.id
        ),
        "Sale exactly at startDate should be included"
      );

      // CASE 2: Exactly at endDate — MUST be excluded.
      await prisma.sale.update({
        where: { id: fixture.sale.id },
        data: { soldAt: endDate },
      });

      result = await getReport();

      assert.equal(
        result.results.some(
          (sale) => sale.id === fixture.sale.id
        ),
        false,
        "Sale exactly at endDate should be excluded"
      );

      // CASE 3: One millisecond before endDate — MUST be included.
      const justBeforeEnd = new Date(
        endDate.getTime() - 1
      );

      await prisma.sale.update({
        where: { id: fixture.sale.id },
        data: { soldAt: justBeforeEnd },
      });

      result = await getReport();

      assert.ok(
        result.results.some(
          (sale) => sale.id === fixture.sale.id
        ),
        "Sale one millisecond before endDate should be included"
      );
    });
  }
);

// --------------------------------------------------
// PRODUCT PROFITABILITY
// --------------------------------------------------

test(
  "product profitability uses historical sale item snapshots",
  async () => {
    await withFixture(async () => {
      const result =
        await reportsService.getProductProfitability({
          ...getReportDateRange(),
          page: 1,
          limit: 20,
        });

      const product = result.results.find(
        (item) => item.productId === PRODUCT_ID
      );

      assert.ok(product);

      assert.ok(product.productName);
      assert.ok(product.sku);

      assert.ok(
        Number(product.grossSales) > 0
      );

      assert.ok(
        Number(product.originalCost) >= 0
      );

      assert.ok(
        Number.isFinite(Number(product.adjustedGrossProfit))
      );
    });
  }
);

// --------------------------------------------------
// CATEGORY PROFITABILITY
// --------------------------------------------------

test(
  "category profitability groups sales using historical category snapshots",
  async () => {
    await withFixture(async () => {
      const result =
        await reportsService.getCategoryProfitability({
          ...getReportDateRange(),
          page: 1,
          limit: 20,
        });

      assert.ok(Array.isArray(result.results));

      assert.ok(result.pagination);

      if (result.results.length) {
        const category = result.results[0];

        assert.ok(category.categoryName);

        assert.ok(
          Number.isInteger(category.productCount)
        );

        assert.ok(
          Number.isFinite(Number(category.adjustedGrossProfit))
        );
      }
    });
  }
);

// --------------------------------------------------
// RETURNS REPORT
// --------------------------------------------------

test(
  "returns report lists approved returns by review activity",
  async () => {
    await withFixture(async (fixture) => {
      const approved = await createAndApproveReturn(
        fixture,
        "RESTOCK"
      );

      const result = await reportsService.getReturnsReport({
        ...getReportDateRange(),
        page: 1,
        limit: 20,
      });

      const returned = result.results.find(
        (item) => item.id === approved.id
      );

      assert.ok(returned);
      assert.equal(returned.status, "APPROVED");

      assert.ok(result.summary.returnCount >= 1);
    });
  }
);

// --------------------------------------------------
// COMPARISON
// --------------------------------------------------

test(
  "comparison returns current and previous period financial summaries",
  async () => {
    await withFixture(async (fixture) => {
      const result = await reportsService.getComparison(
        getReportDateRange()
      );

      assert.ok(result.current);
      assert.ok(result.previous);
      assert.ok(result.changes);

      assert.ok(result.current.saleCount >= 1);

      assert.ok(
        Number.isFinite(Number(result.current.grossSales))
      );

      assert.ok(
        Object.hasOwn(
          result.changes,
          "adjustedGrossProfitPercentage"
        )
      );

      assert.equal(
        result.previous.endDate.getTime(),
        result.current.startDate.getTime()
      );

      assert.ok(fixture.sale.id);
    });
  }
);
test(
  "RepeatableRead transaction keeps a consistent snapshot during concurrent commits",
  async () => {
    const suffix = randomBytes(6).toString("hex");

    const firstUser = await createTestUser("MANAGER");

    const secondUser = await createTestUser("MANAGER");

    try {
      await prisma.$transaction(
        async (tx) => {
          // Establish the transaction snapshot.
          const initialCount = await tx.user.count({
            where: {
              id: firstUser.id,
            },
          });

          assert.equal(initialCount, 1);

          // Commit a concurrent change outside this transaction.
          await prisma.user.create({
            data: {
              username: `reports-concurrent-${suffix}`,
              passwordHash: "reports-test-only-not-a-real-password-hash",
              role: "MANAGER",
              isActive: true,
            },
          });

          // The existing transaction must retain its snapshot.
          const secondCount = await tx.user.count({
            where: {
              username: `reports-concurrent-${suffix}`,
            },
          });

          assert.equal(
            secondCount,
            0,
            "Existing RepeatableRead snapshot must not see a later commit"
          );
        },
        {
          isolationLevel: "RepeatableRead",
        }
      );

      // A new transaction must see the committed record.
      const visibleRecord = await prisma.user.findUnique({
        where: {
          username: `reports-concurrent-${suffix}`,
        },
      });

      assert.ok(
        visibleRecord,
        "A new transaction must see the committed record"
      );
    } finally {
      await prisma.user.deleteMany({
        where: {
          username: `reports-concurrent-${suffix}`,
        },
      });

      await prisma.user.deleteMany({
        where: {
          id: {
            in: [firstUser.id, secondUser.id],
          },
        },
      });
    }
  }
);
// --------------------------------------------------
// VALIDATION
// --------------------------------------------------

test(
  "reports reject an invalid date range",
  async () => {
    await assert.rejects(
      () =>
        reportsService.getOverview({
          startDate: new Date("invalid"),
          endDate: new Date(),
        }),
      /valid start date is required/i
    );
  }
);

test(
  "reports reject a start date later than the end date",
  async () => {
    await assert.rejects(
      () =>
        reportsService.getOverview({
          startDate: new Date("2026-12-12T00:00:00.000Z"),
          endDate: new Date("2026-12-10T00:00:00.000Z"),
        }),
      /start date must be earlier than end date/i
    );
  }
);

test(
  "reports reject invalid pagination values",
  async () => {
    await withFixture(async () => {
      await assert.rejects(
        () =>
          reportsService.getSalesReport({
            ...getReportDateRange(),
            page: 0,
            limit: 20,
          }),
        /page must be a positive integer/i
      );

      await assert.rejects(
        () =>
          reportsService.getSalesReport({
            ...getReportDateRange(),
            page: 1,
            limit: 101,
          }),
        /limit must be between 1 and 100/i
      );
    });
  }
);
