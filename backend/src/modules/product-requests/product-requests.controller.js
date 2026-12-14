import * as productRequestsService from "./product-requests.service.js";

import {
  createProductRequestSchema,
  listProductRequestsSchema,
  productDemandAnalyticsSchema,
} from "./product-requests.validation.js";

// --------------------------------------------------
// VALIDATION RESPONSE
// --------------------------------------------------

const sendValidationError = (res, error) => {
  return res.status(400).json({
    status: "fail",

    message: "Validation failed.",

    errors: error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
};

// --------------------------------------------------
// CREATE REQUEST
// SELLER / CASHIER
// --------------------------------------------------

export const createProductRequest = async (req, res) => {
  const parsed = createProductRequestSchema.safeParse(req.body);

  if (!parsed.success) {
    return sendValidationError(res, parsed.error);
  }

  const result = await productRequestsService.createProductRequest(
    parsed.data,
    req.user.id
  );

  return res.status(201).json({
    status: "success",

    message: "Customer product demand registered successfully.",

    data: {
      request: result,
    },
  });
};

// --------------------------------------------------
// LIST REQUESTS
// MANAGER
// --------------------------------------------------

export const getProductRequests = async (req, res) => {
  const parsed = listProductRequestsSchema.safeParse(req.query);

  if (!parsed.success) {
    return sendValidationError(res, parsed.error);
  }

  const result = await productRequestsService.getProductRequests(
    parsed.data
  );

  return res.status(200).json({
    status: "success",
    ...result,
  });
};

// --------------------------------------------------
// DEMAND ANALYTICS
// MANAGER
// --------------------------------------------------

export const getProductDemandAnalytics = async (req, res) => {
  const parsed = productDemandAnalyticsSchema.safeParse(req.query);

  if (!parsed.success) {
    return sendValidationError(res, parsed.error);
  }

  const result =
    await productRequestsService.getProductDemandAnalytics(
      parsed.data
    );

  return res.status(200).json({
    status: "success",
    ...result,
  });
};