
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";

import * as productRequestsRepository from "./product-requests.repository.js";

// --------------------------------------------------
// FIXTURES
// NEVER RUN AGAINST A PRODUCTION DATABASE.
// --------------------------------------------------

const suffix = () => randomBytes(6).toString("hex");

const createTestUser = async () => {
  const id = suffix();

  return prisma.user.create({
    data: {
      username: `product-demand-test-${id}`,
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

const createRequest = async (
  requestedById,
  overrides = {}
) => {
  const name = overrides.productName || "Paracetamol";

  return productRequestsRepository.createProductRequest({
    productName: name,
    strength: overrides.strength ?? "500mg",
    dosageForm: overrides.dosageForm ?? "Tablet",
    brandName: overrides.brandName ?? "Example Brand",
    normalizedKey:
      overrides.normalizedKey ??
      JSON.stringify([
        name.trim().toLowerCase(),
        (overrides.strength ?? "500mg").trim().toLowerCase(),
        (overrides.dosageForm ?? "Tablet").trim().toLowerCase(),
        (overrides.brandName ?? "Example Brand").trim().toLowerCase(),
      ]),
    requestedQuantity: overrides.requestedQuantity ?? "2",
    quantityUnit: overrides.quantityUnit ?? "Box",
    notes: overrides.notes ?? "Repository integration test",
    requestedById,
  });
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

// --------------------------------------------------
// CREATE
// --------------------------------------------------

test(
  "creates a product demand request with employee information",
  async () => {
    await withFixture(async (user) => {
      const request = await createRequest(user.id);

      assert.ok(request.id);
      assert.equal(request.productName, "Paracetamol");
      assert.equal(request.strength, "500mg");
      assert.equal(request.dosageForm, "Tablet");
      assert.equal(request.brandName, "Example Brand");

      assert.equal(request.requestedBy.id, user.id);
      assert.equal(request.requestedBy.username, user.username);

      assert.equal(request.requestedQuantity.toString(), "2");
      assert.equal(request.quantityUnit, "Box");

      assert.ok(request.requestedAt instanceof Date);
    });
  }
);

test(
  "preserves separate database records for repeated product requests",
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

// --------------------------------------------------
// HISTORY
// --------------------------------------------------

test(
  "retrieves product requests ordered newest first",
  async () => {
    await withFixture(async (user) => {
      await createRequest(user.id);
      await createRequest(user.id);

      const result =
        await productRequestsRepository.findProductRequests({
          skip: 0,
          take: 20,
        });

      const userRequests = result.requests.filter(
        (request) => request.requestedBy.id === user.id
      );

      assert.equal(userRequests.length, 2);

      assert.ok(
        userRequests[0].requestedAt >=
          userRequests[1].requestedAt
      );
    });
  }
);

test(
  "filters request history using an inclusive start and exclusive end date",
  async () => {
    await withFixture(async (user) => {
      const startDate = new Date("2026-12-12T00:00:00.000Z");
      const endDate = new Date("2026-12-14T00:00:00.000Z");

      const first = await createRequest(user.id);
      const second = await createRequest(user.id);

      await prisma.productDemandRequest.update({
        where: { id: first.id },
        data: { requestedAt: startDate },
      });

      await prisma.productDemandRequest.update({
        where: { id: second.id },
        data: { requestedAt: endDate },
      });

      const result =
        await productRequestsRepository.findProductRequests({
          startDate,
          endDate,
          skip: 0,
          take: 20,
        });

      const userRequests = result.requests.filter(
        (request) => request.requestedBy.id === user.id
      );

      assert.equal(userRequests.length, 1);
      assert.equal(userRequests[0].id, first.id);
    });
  }
);

test(
  "paginates request history correctly",
  async () => {
    await withFixture(async (user) => {
      await createRequest(user.id);
      await createRequest(user.id);
      await createRequest(user.id);

      const firstPage =
        await productRequestsRepository.findProductRequests({
          skip: 0,
          take: 2,
        });

      const secondPage =
        await productRequestsRepository.findProductRequests({
          skip: 2,
          take: 2,
        });

      const firstIds = firstPage.requests
        .filter((item) => item.requestedBy.id === user.id)
        .map((item) => item.id);

      const secondIds = secondPage.requests
        .filter((item) => item.requestedBy.id === user.id)
        .map((item) => item.id);

      assert.equal(firstIds.length, 2);
      assert.ok(secondIds.length >= 1);

      assert.equal(
        firstIds.some((id) => secondIds.includes(id)),
        false
      );
    });
  }
);

// --------------------------------------------------
// ANALYTICS
// --------------------------------------------------

test(
  "groups equivalent normalized product requests and counts them",
  async () => {
    await withFixture(async (user) => {
      const key = JSON.stringify([
        "paracetamol",
        "500mg",
        "tablet",
        "example brand",
      ]);

      await createRequest(user.id, {
        productName: "Paracetamol",
        normalizedKey: key,
      });

      await createRequest(user.id, {
        productName: "PARACETAMOL",
        normalizedKey: key,
      });

      const result =
        await productRequestsRepository.findProductDemandAnalytics({
          startDate: new Date(Date.now() - 60_000),
          endDate: new Date(Date.now() + 60_000),
          skip: 0,
          take: 20,
        });

      const product = result.products.find(
        (item) => item.normalizedKey === key
      );

      assert.ok(product);
      assert.equal(Number(product.requestCount), 2);
      assert.equal(Number(result.summary.totalRequests) >= 2, true);
      assert.equal(Number(result.summary.uniqueProducts) >= 1, true);
    });
  }
);

test(
  "keeps different strengths as separate analytics products",
  async () => {
    await withFixture(async (user) => {
      const firstKey = JSON.stringify([
        "paracetamol",
        "500mg",
        "tablet",
        "example brand",
      ]);

      const secondKey = JSON.stringify([
        "paracetamol",
        "1000mg",
        "tablet",
        "example brand",
      ]);

      await createRequest(user.id, {
        strength: "500mg",
        normalizedKey: firstKey,
      });

      await createRequest(user.id, {
        strength: "1000mg",
        normalizedKey: secondKey,
      });

      const result =
        await productRequestsRepository.findProductDemandAnalytics({
          startDate: new Date(Date.now() - 60_000),
          endDate: new Date(Date.now() + 60_000),
          skip: 0,
          take: 20,
        });

      const first = result.products.find(
        (item) => item.normalizedKey === firstKey
      );

      const second = result.products.find(
        (item) => item.normalizedKey === secondKey
      );

      assert.ok(first);
      assert.ok(second);

      assert.equal(Number(first.requestCount), 1);
      assert.equal(Number(second.requestCount), 1);
    });
  }
);

test(
  "analytics pagination returns the requested number of product groups",
  async () => {
    await withFixture(async (user) => {
      const products = [
        ["Paracetamol", "500mg"],
        ["Ibuprofen", "200mg"],
        ["Cetirizine", "10mg"],
      ];

      for (const [productName, strength] of products) {
        const key = JSON.stringify([
          productName.toLowerCase(),
          strength.toLowerCase(),
          "tablet",
          "example brand",
        ]);

        await createRequest(user.id, {
          productName,
          strength,
          normalizedKey: key,
        });
      }

      const result =
        await productRequestsRepository.findProductDemandAnalytics({
          startDate: new Date(Date.now() - 60_000),
          endDate: new Date(Date.now() + 60_000),
          skip: 0,
          take: 2,
        });

      assert.equal(result.products.length, 2);
      assert.ok(Number(result.total) >= 3);
    });
  }
);
