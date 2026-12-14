import { Router } from "express";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import * as productRequestsController from "./product-requests.controller.js";

const router = Router();

// All routes require an authenticated employee.
router.use(authenticate);

// --------------------------------------------------
// CREATE CUSTOMER DEMAND
// SELLER / CASHIER
// --------------------------------------------------

router.post(
  "/",
  authorize("SELLER", "CASHIER", "MANAGER"),
  productRequestsController.createProductRequest
);

// --------------------------------------------------
// MANAGER DEMAND HISTORY
// --------------------------------------------------

router.get(
  "/",
  authorize("MANAGER"),
  productRequestsController.getProductRequests
);

// --------------------------------------------------
// MANAGER DEMAND ANALYTICS
// --------------------------------------------------

router.get(
  "/analytics",
  authorize("MANAGER"),
  productRequestsController.getProductDemandAnalytics
);

export default router;