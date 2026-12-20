
import { Router } from "express";

import * as reportsController from "./reports.controller.js";

import {
  validateOverviewQuery,
  validateProfitTrendQuery,
  validateProductProfitabilityQuery,
  validateCategoryProfitabilityQuery,
  validateSalesQuery,
  validateReturnsQuery,
  validateComparisonQuery,
  validateReportExportQuery,
} from "./reports.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

// --------------------------------------------------
// AUTHORIZATION
// --------------------------------------------------

router.use(authenticate);
router.use(authorize("MANAGER"));

// --------------------------------------------------
// REPORT ENDPOINTS
// --------------------------------------------------

// GET /api/reports/overview
router.get(
  "/overview",
  validateOverviewQuery,
  reportsController.getOverview,
);

// GET /api/reports/profit/trend
router.get(
  "/profit/trend",
  validateProfitTrendQuery,
  reportsController.getProfitTrend,
);

// GET /api/reports/profit/products
router.get(
  "/profit/products",
  validateProductProfitabilityQuery,
  reportsController.getProductProfitability,
);

// GET /api/reports/profit/categories
router.get(
  "/profit/categories",
  validateCategoryProfitabilityQuery,
  reportsController.getCategoryProfitability,
);

// GET /api/reports/sales
router.get(
  "/sales",
  validateSalesQuery,
  reportsController.getSalesReport,
);

// GET /api/reports/returns
router.get(
  "/returns",
  validateReturnsQuery,
  reportsController.getReturnsReport,
);

// GET /api/reports/comparison
router.get(
  "/comparison",
  validateComparisonQuery,
  reportsController.getComparison,
);
// COMPLETE REPORT EXPORT
router.get(
  "/export",
  validateReportExportQuery,
  reportsController.getReportExport
);
export default router;
