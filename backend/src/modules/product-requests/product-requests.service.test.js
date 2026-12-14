
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";

import * as productRequestsService from "./product-requests.service.js";

// --------------------------------------------------
// FIXTURES
// NEVER RUN AGAINST A PRODUCTION DATABASE.
// --------------------------------------------------

const suffix = () => randomBytes(6).toString("hex");

const createTestUser = async () => {
  const id = suffix();

  return prisma.user.create({
    data: {
      username: `product-demand-service-${id}`,
      passwordHash: "product-demand-test-only-not-a-real-password-hash",
      role: "MANAGER",
      isActive: true,
    },
    select: {
      id: true,
      username: true,
    },
  });
};

const createRequest = async (userId, data = {}) => {
  return productRequestsService.createProductRequest(
    {
      productName: data.productName ?? "Paracetamol",
      strength: data.strength ?? "500mg",
      dosageForm: data.dosageForm ?? "Tablet",
      brandName: data.brandName ?? "Example Brand",
      requestedQuantity: data.requestedQuantity ?? "2",
      quantityUnit: data.quantityUnit ?? "Box",
      notes: data.notes ?? "Service integration test",
    },
    userId
  );
};

const withFixture = async (callback) => {
  const user = await createTestUser();

  try {
    await callback(user);
  } finally {
    await prisma.productDemandRequest.deleteMany({
      where: {
        requestedById: user.id,
      },
    });

    await prisma.user.delete({
      where: {
        id: user.id,
      },
    });
  }
};

const getDateRange = () => ({
  startDate: new Date(Date.now() - 60_000),
  endDate: new Date(Date.now() + 60_000),
});

// --------------------------------------------------
// CREATE
// --------------------------------------------------

test(
  "creates a product request with a normalized identity key",
  async () => {
    await withFixture(async (user) => {
      const request = await createRequest(user.id, {
        productName: "  Paracetamol  ",
        strength: "500MG",
        dosageForm: " TABLET ",
        brandName: "Example Brand",
      });

      const stored = await prisma.productDemandRequest.findUnique({
        where: {
          id: request.id,
        },
      });

      assert.ok(stored);

      assert.equal(
        stored.normalizedKey,
        JSON.stringify([
          "paracetamol",
          "500mg",
          "tablet",
          "example brand",
        ])
      );
    });
  }
);

test(
  "normalizes repeated whitespace and letter case",
  async () => {
    await withFixture(async (user) => {
      const first = await createRequest(user.id, {
        productName: "Paracetamol",
        strength: "500mg",
        dosageForm: "Tablet",
        brandName: "Example Brand",
      });

      const second = await createRequest(user.id, {
        productName: "  PARACETAMOL  ",
        strength: " 500MG ",
        dosageForm: " TABLET ",
        brandName: " Example   Brand ",
      });

      const firstStored = await prisma.productDemandRequest.findUnique({
        where: { id: first.id },
      });

      const secondStored = await prisma.productDemandRequest.findUnique({
        where: { id: second.id },
      });

      assert.equal(
        firstStored.normalizedKey,
        secondStored.normalizedKey
      );
    });
  }
);

test(
  "keeps repeated customer requests as separate records",
  async () => {
    await withFixture(async (user) => {
      const first = await createRequest(user.id);
      const second = await createRequest(user.id);

      assert.notEqual(first.id, second.id);

      const count = await prisma.productDemandRequest.count({
        where: {
          requestedById: user.id,
        },
      });

      assert.equal(count, 2);
    });
  }
);

test(
  "rejects creation when the requesting employee ID is missing",
  async () => {
    await assert.rejects(
      () =>
        productRequestsService.createProductRequest({
          productName: "Paracetamol",
        }),
      {
        message: "Authenticated employee information is missing.",
        statusCode: 401,
      }
    );
  }
);

// --------------------------------------------------
// REQUEST HISTORY
// --------------------------------------------------

test(
  "returns request history with correct pagination",
  async () => {
    await withFixture(async (user) => {
      await createRequest(user.id);
      await createRequest(user.id);
      await createRequest(user.id);

      const result =
        await productRequestsService.getProductRequests({
          ...getDateRange(),
          page: 1,
          limit: 2,
        });

      const ownRequests = result.data.requests.filter(
        (request) => request.requestedBy.id === user.id
      );

      assert.equal(ownRequests.length, 2);
      assert.equal(result.pagination.page, 1);
      assert.equal(result.pagination.limit, 2);
      assert.ok(result.pagination.total >= 3);
      assert.ok(result.pagination.totalPages >= 2);
    });
  }
);

test(
  "returns an empty request history when no records match the date range",
  async () => {
    await withFixture(async (user) => {
      await createRequest(user.id);

      const result =
        await productRequestsService.getProductRequests({
          startDate: new Date("2020-01-01T00:00:00.000Z"),
          endDate: new Date("2020-01-02T00:00:00.000Z"),
          page: 1,
          limit: 20,
        });

      assert.equal(
        result.data.requests.some(
          (request) => request.requestedBy.id === user.id
        ),
        false
      );
    });
  }
);

// --------------------------------------------------
// ANALYTICS
// --------------------------------------------------

test(
  "groups equivalent product requests into one analytics result",
  async () => {
    await withFixture(async (user) => {
      await createRequest(user.id, {
        productName: "Paracetamol",
        strength: "500mg",
        dosageForm: "Tablet",
        brandName: "Example Brand",
      });

      await createRequest(user.id, {
        productName: " PARACETAMOL ",
        strength: "500MG",
        dosageForm: " TABLET ",
        brandName: "Example   Brand",
      });

      const result =
        await productRequestsService.getProductDemandAnalytics({
          ...getDateRange(),
          page: 1,
          limit: 20,
        });

      const product = result.data.products.find(
        (item) => item.productName.trim().toLowerCase() === "paracetamol"
      );

      assert.ok(product);
      assert.equal(product.requestCount, 2);
    });
  }
);

test(
  "keeps different strengths separate in demand analytics",
  async () => {
    await withFixture(async (user) => {
      await createRequest(user.id, {
        strength: "500mg",
      });

      await createRequest(user.id, {
        strength: "1000mg",
      });

      const result =
        await productRequestsService.getProductDemandAnalytics({
          ...getDateRange(),
          page: 1,
          limit: 20,
        });

      const products = result.data.products.filter(
        (item) => item.productName === "Paracetamol"
      );

      assert.equal(products.length, 2);
    });
  }
);

test(
  "returns analytics summary and pagination metadata",
  async () => {
    await withFixture(async (user) => {
      await createRequest(user.id);
      await createRequest(user.id);

      const result =
        await productRequestsService.getProductDemandAnalytics({
          ...getDateRange(),
          page: 1,
          limit: 10,
        });

      assert.ok(result.summary.totalRequests >= 2);
      assert.ok(result.summary.uniqueProducts >= 1);

      assert.equal(result.pagination.page, 1);
      assert.equal(result.pagination.limit, 10);
      assert.ok(result.pagination.total >= 1);

      assert.ok(result.results >= 1);
      assert.ok(result.period.startDate instanceof Date);
      assert.ok(result.period.endDate instanceof Date);
    });
  }
);

test(
  "uses the default 30-day analytics period",
  async () => {
    await withFixture(async () => {
      const before = Date.now();

      const result =
        await productRequestsService.getProductDemandAnalytics({
          page: 1,
          limit: 10,
        });

      const after = Date.now();

      const duration =
        result.period.endDate.getTime() -
        result.period.startDate.getTime();

      const expectedDuration = 30 * 24 * 60 * 60 * 1000;

      assert.equal(duration, expectedDuration);

      assert.ok(
        result.period.endDate.getTime() >= before &&
        result.period.endDate.getTime() <= after
      );
    });
  }
);

test(
  "rejects analytics with an incomplete date range",
  async () => {
    await assert.rejects(
      () =>
        productRequestsService.getProductDemandAnalytics({
          startDate: new Date("2026-12-01T00:00:00.000Z"),
          page: 1,
          limit: 10,
        }),
      {
        message: "Invalid analytics date range.",
        statusCode: 400,
      }
    );
  }
);

test(
  "rejects analytics when start date is later than end date",
  async () => {
    await assert.rejects(
      () =>
        productRequestsService.getProductDemandAnalytics({
          startDate: new Date("2026-12-14T00:00:00.000Z"),
          endDate: new Date("2026-12-01T00:00:00.000Z"),
          page: 1,
          limit: 10,
        }),
      {
        message: "Invalid analytics date range.",
        statusCode: 400,
      }
    );
  }
);
