import { prisma } from "../../config/database.js";

// --------------------------------------------------
// CREATE REQUEST
// --------------------------------------------------

export const createProductRequest = async (data, db = prisma) => {
  return db.productDemandRequest.create({
    data,
    select: {
      id: true,
      productName: true,
      strength: true,
      dosageForm: true,
      brandName: true,
      requestedQuantity: true,
      quantityUnit: true,
      notes: true,
      requestedAt: true,

      requestedBy: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// LIST REQUESTS
// --------------------------------------------------

export const findProductRequests = async (
  { startDate, endDate, skip, take },
  db = prisma
) => {
  const where = {};

  if (startDate && endDate) {
    where.requestedAt = {
      gte: startDate,
      lt: endDate,
    };
  }

  const [requests, total] = await Promise.all([
    db.productDemandRequest.findMany({
      where,
      select: {
        id: true,
        productName: true,
        strength: true,
        dosageForm: true,
        brandName: true,
        requestedQuantity: true,
        quantityUnit: true,
        notes: true,
        requestedAt: true,

        requestedBy: {
          select: {
            id: true,
            username: true,
          },
        },
      },

      orderBy: [
        { requestedAt: "desc" },
        { id: "desc" },
      ],

      skip,
      take,
    }),

    db.productDemandRequest.count({
      where,
    }),
  ]);

  return {
    requests,
    total,
  };
};

// --------------------------------------------------
// DEMAND ANALYTICS
// --------------------------------------------------

export const findProductDemandAnalytics = async (
  { startDate, endDate, skip, take },
  db = prisma
) => {
  // Each normalizedKey represents one product identity.
  // Every customer request remains a separate database row.

  const products = await db.$queryRaw`
    SELECT
      "normalizedKey",

      MIN("productName") AS "productName",
      MIN("strength") AS "strength",
      MIN("dosageForm") AS "dosageForm",
      MIN("brandName") AS "brandName",

      COUNT(*)::INTEGER AS "requestCount",

      MAX("requestedAt") AS "lastRequestedAt"

    FROM "ProductDemandRequest"

    WHERE
      "requestedAt" >= ${startDate}
      AND "requestedAt" < ${endDate}

    GROUP BY "normalizedKey"

    ORDER BY
      COUNT(*) DESC,
      MAX("requestedAt") DESC,
      MIN("productName") ASC

    LIMIT ${take}
    OFFSET ${skip}
  `;

  const [summaryRows, total] = await Promise.all([
    db.$queryRaw`
      SELECT
        COUNT(*)::INTEGER AS "totalRequests",

        COUNT(DISTINCT "normalizedKey")::INTEGER
          AS "uniqueProducts"

      FROM "ProductDemandRequest"

      WHERE
        "requestedAt" >= ${startDate}
        AND "requestedAt" < ${endDate}
    `,

    db.$queryRaw`
      SELECT
        COUNT(DISTINCT "normalizedKey")::INTEGER AS "total"

      FROM "ProductDemandRequest"

      WHERE
        "requestedAt" >= ${startDate}
        AND "requestedAt" < ${endDate}
    `,
  ]);

  return {
    products,
    summary: summaryRows[0],
    total: total[0]?.total ?? 0,
  };
};