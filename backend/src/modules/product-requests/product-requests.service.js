import AppError from "../../utils/appError.js";

import * as productRequestsRepository from "./product-requests.repository.js";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const DEFAULT_ANALYTICS_DAYS = 30;

// --------------------------------------------------
// NORMALIZATION
// --------------------------------------------------

const normalizeText = (value) => {
  if (!value) {
    return "";
  }

  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en-US");
};

const createNormalizedKey = ({
  productName,
  strength,
  dosageForm,
  brandName,
}) => {
  return JSON.stringify([
    normalizeText(productName),
    normalizeText(strength),
    normalizeText(dosageForm),
    normalizeText(brandName),
  ]);
};

// --------------------------------------------------
// PAGINATION
// --------------------------------------------------

const createPagination = ({ page, limit, total }) => {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
};

// --------------------------------------------------
// CREATE PRODUCT REQUEST
// --------------------------------------------------

export const createProductRequest = async (data, requestedById) => {
  if (!requestedById) {
    throw new AppError("Authenticated employee information is missing.", 401);
  }

  const normalizedKey = createNormalizedKey(data);

  return productRequestsRepository.createProductRequest({
    productName: data.productName,
    strength: data.strength,
    dosageForm: data.dosageForm,
    brandName: data.brandName,

    normalizedKey,

    requestedQuantity: data.requestedQuantity ?? null,
    quantityUnit: data.quantityUnit,
    notes: data.notes,

    requestedById,
  });
};

// --------------------------------------------------
// LIST PRODUCT REQUESTS
// --------------------------------------------------

export const getProductRequests = async ({
  startDate,
  endDate,
  page,
  limit,
}) => {
  const skip = (page - 1) * limit;

  const result = await productRequestsRepository.findProductRequests({
    startDate,
    endDate,
    skip,
    take: limit,
  });

  return {
    results: result.requests.length,

    pagination: createPagination({
      page,
      limit,
      total: result.total,
    }),

    data: {
      requests: result.requests,
    },
  };
};

// --------------------------------------------------
// PRODUCT DEMAND ANALYTICS
// --------------------------------------------------

export const getProductDemandAnalytics = async ({
  startDate,
  endDate,
  page,
  limit,
}) => {
  // Default period: last 30 days.
  if (!startDate && !endDate) {
    endDate = new Date();

    startDate = new Date(
      endDate.getTime() -
        DEFAULT_ANALYTICS_DAYS * 24 * 60 * 60 * 1000
    );
  }

  if (!startDate || !endDate || startDate >= endDate) {
    throw new AppError("Invalid analytics date range.", 400);
  }

  const skip = (page - 1) * limit;

  const result =
    await productRequestsRepository.findProductDemandAnalytics({
      startDate,
      endDate,
      skip,
      take: limit,
    });

  return {
    period: {
      startDate,
      endDate,
    },

    summary: {
      totalRequests: Number(result.summary?.totalRequests ?? 0),

      uniqueProducts: Number(result.summary?.uniqueProducts ?? 0),
    },

    results: result.products.length,

    pagination: createPagination({
      page,
      limit,
      total: Number(result.total),
    }),

    data: {
      products: result.products.map((product) => ({
        productName: product.productName,
        strength: product.strength,
        dosageForm: product.dosageForm,
        brandName: product.brandName,

        requestCount: Number(product.requestCount),

        lastRequestedAt: product.lastRequestedAt,
      })),
    },
  };
};