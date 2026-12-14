
import { Router } from "express";

import * as salesOrderController from "./sales-order.controller.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCreateSalesOrder,
  validateAddSalesOrderItem,
  validateUpdateSalesOrderItem,
  validateUpdateSalesOrderNotes,
  validateReturnSalesOrder,
  validateCancelSalesOrder,
  validateSalesOrderId,
  validateSalesOrderItemId,
} from "./sales-order.validation.js";

const router = Router();

// All sales order endpoints require authentication.
router.use(authenticate);

// --------------------------------------------------
// GET SALES ORDERS
// --------------------------------------------------

// Seller: own orders
// Cashier: submitted orders and assigned orders
// Manager: all orders
router.get(
  "/",
  authorize("MANAGER", "CASHIER", "SELLER"),
  salesOrderController.getAllSalesOrders
);

// --------------------------------------------------
// CREATE SALES ORDER
// --------------------------------------------------

router.post(
  "/",
  authorize("SELLER"),
  validateCreateSalesOrder,
  salesOrderController.createSalesOrder
);

// --------------------------------------------------
// GET SALES ORDER DETAILS
// --------------------------------------------------

router.get(
  "/:orderId",
  authorize("MANAGER", "CASHIER", "SELLER"),
  validateSalesOrderId,
  salesOrderController.getSalesOrderById
);

// --------------------------------------------------
// ADD ITEM
// --------------------------------------------------

router.post(
  "/:orderId/items",
  authorize("SELLER", "CASHIER"),
  validateSalesOrderId,
  validateAddSalesOrderItem,
  salesOrderController.addSalesOrderItem
);

// --------------------------------------------------
// UPDATE ITEM
// --------------------------------------------------

router.patch(
  "/:orderId/items/:itemId",
  authorize("SELLER", "CASHIER"),
  validateSalesOrderItemId,
  validateUpdateSalesOrderItem,
  salesOrderController.updateSalesOrderItem
);

// --------------------------------------------------
// REMOVE ITEM
// --------------------------------------------------

router.delete(
  "/:orderId/items/:itemId",
  authorize("SELLER", "CASHIER"),
  validateSalesOrderItemId,
  salesOrderController.removeSalesOrderItem
);

// --------------------------------------------------
// UPDATE NOTES
// --------------------------------------------------

router.patch(
  "/:orderId/notes",
  authorize("SELLER", "CASHIER"),
  validateSalesOrderId,
  validateUpdateSalesOrderNotes,
  salesOrderController.updateSalesOrderNotes
);

// --------------------------------------------------
// SUBMIT ORDER
// --------------------------------------------------

router.post(
  "/:orderId/submit",
  authorize("SELLER"),
  validateSalesOrderId,
  salesOrderController.submitSalesOrder
);

// --------------------------------------------------
// CLAIM ORDER
// --------------------------------------------------

router.post(
  "/:orderId/claim",
  authorize("CASHIER"),
  validateSalesOrderId,
  salesOrderController.claimSalesOrder
);

// --------------------------------------------------
// RETURN ORDER TO SELLER
// --------------------------------------------------

router.post(
  "/:orderId/return",
  authorize("CASHIER"),
  validateSalesOrderId,
  validateReturnSalesOrder,
  salesOrderController.returnSalesOrderToSeller
);

// --------------------------------------------------
// CANCEL ORDER
// --------------------------------------------------

router.post(
  "/:orderId/cancel",
  authorize("MANAGER", "CASHIER", "SELLER"),
  validateSalesOrderId,
  validateCancelSalesOrder,
  salesOrderController.cancelSalesOrder
);

export default router;
