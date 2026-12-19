
import { Router } from "express";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCreateSupplierInvoice,
  validateUpdateSupplierInvoice,
  validateSupplierInvoiceId,
  validateAttachReceipt,
  validateDetachReceiptParams,
  validateCreateSupplierInvoicePayment,
  validateListSupplierInvoices,
  validateVoidSupplierInvoice,
  validateReopenSupplierInvoice,
} from "./supplier-invoice.validation.js";

import {
  createSupplierInvoice,
  getSupplierInvoices,
  getSupplierInvoice,
  updateSupplierInvoice,
  attachStockReceipt,
  detachStockReceipt,
  recordSupplierInvoicePayment,
  getSupplierInvoicePayments,
  finalizeSupplierInvoice,
  reopenSupplierInvoice,
  voidSupplierInvoice,
  refreshInvoiceTotals,
} from "./supplier-invoice.controller.js";

const router = Router();

// All supplier invoice operations require an authenticated manager.
router.use(authenticate);
router.use(authorize("MANAGER"));

// ==================================================
// INVOICE COLLECTION
// ==================================================

router
  .route("/")
  .post(
    validateCreateSupplierInvoice,
    createSupplierInvoice
  )
  .get(
    validateListSupplierInvoices,
    getSupplierInvoices
  );

// ==================================================
// INVOICE DETAILS
// ==================================================

router
  .route("/:invoiceId")
  .get(
    validateSupplierInvoiceId,
    getSupplierInvoice
  )
  .patch(
    validateSupplierInvoiceId,
    validateUpdateSupplierInvoice,
    updateSupplierInvoice
  );

// ==================================================
// RECEIPT ATTACHMENT
// ==================================================

router.post(
  "/:invoiceId/receipts",
  validateSupplierInvoiceId,
  validateAttachReceipt,
  attachStockReceipt
);

router.delete(
  "/:invoiceId/receipts/:receiptId",
  validateDetachReceiptParams,
  detachStockReceipt
);

// ==================================================
// INVOICE PAYMENTS
// ==================================================

router
  .route("/:invoiceId/payments")
  .post(
    validateSupplierInvoiceId,
    validateCreateSupplierInvoicePayment,
    recordSupplierInvoicePayment
  )
  .get(
    validateSupplierInvoiceId,
    getSupplierInvoicePayments
  );

// ==================================================
// FINALIZE INVOICE
// ==================================================

router.post(
  "/:invoiceId/finalize",
  validateSupplierInvoiceId,
  finalizeSupplierInvoice
);

// ==================================================
// REOPEN INVOICE
// ==================================================

router.post(
  "/:invoiceId/reopen",
  validateSupplierInvoiceId,
  validateReopenSupplierInvoice,
  reopenSupplierInvoice
);

// ==================================================
// VOID INVOICE
// ==================================================

router.post(
  "/:invoiceId/void",
  validateSupplierInvoiceId,
  validateVoidSupplierInvoice,
  voidSupplierInvoice
);

// ==================================================
// REFRESH INVOICE TOTALS
// ==================================================

router.post(
  "/:invoiceId/refresh-totals",
  validateSupplierInvoiceId,
  refreshInvoiceTotals
);

export default router;
