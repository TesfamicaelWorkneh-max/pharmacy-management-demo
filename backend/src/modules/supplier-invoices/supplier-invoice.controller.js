
import * as service from "./supplier-invoice.service.js";

// ==================================================
// CREATE INVOICE
// ==================================================

export const createSupplierInvoice = async (
  req,
  res,
  next
) => {
  try {
    const invoice =
      await service.createSupplierInvoice(
        req.body,
        req.user
      );

    return res.status(201).json({
      status: "success",
      message: "Supplier invoice created successfully.",
      data: { invoice },
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// GET ALL INVOICES
// ==================================================

export const getSupplierInvoices = async (
  req,
  res,
  next
) => {
  try {
    const query = req.validatedQuery ?? req.query;

    const result =
      await service.getSupplierInvoices(
        query,
        req.user
      );

    return res.status(200).json({
      status: "success",
      results: result.invoices?.length ?? 0,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// GET SINGLE INVOICE
// ==================================================

export const getSupplierInvoice = async (
  req,
  res,
  next
) => {
  try {
    const invoice =
      await service.getSupplierInvoice(
        req.params.invoiceId,
        req.user
      );

    return res.status(200).json({
      status: "success",
      data: { invoice },
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// UPDATE INVOICE
// ==================================================

export const updateSupplierInvoice = async (
  req,
  res,
  next
) => {
  try {
    const invoice =
      await service.updateSupplierInvoice(
        req.params.invoiceId,
        req.body,
        req.user
      );

    return res.status(200).json({
      status: "success",
      message: "Supplier invoice updated successfully.",
      data: { invoice },
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// ATTACH RECEIPT
// ==================================================

export const attachStockReceipt = async (
  req,
  res,
  next
) => {
  try {
    const result =
      await service.attachStockReceiptToInvoice(
        req.params.invoiceId,
        req.body.receiptId,
        req.user
      );

    return res.status(200).json({
      status: "success",
      message: "Stock receipt attached successfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// DETACH RECEIPT
// ==================================================

export const detachStockReceipt = async (
  req,
  res,
  next
) => {
  try {
    const invoice =
      await service.detachStockReceiptFromInvoice(
        req.params.invoiceId,
        req.params.receiptId,
        req.user
      );

    return res.status(200).json({
      status: "success",
      message: "Stock receipt detached successfully.",
      data: { invoice },
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// RECORD PAYMENT
// ==================================================

export const recordSupplierInvoicePayment = async (
  req,
  res,
  next
) => {
  try {
    const result =
      await service.recordSupplierInvoicePayment(
        req.params.invoiceId,
        req.body,
        req.user
      );

    return res.status(201).json({
      status: "success",
      message: "Supplier invoice payment recorded successfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// GET PAYMENTS
// ==================================================

export const getSupplierInvoicePayments = async (
  req,
  res,
  next
) => {
  try {
    const result =
      await service.getSupplierInvoicePayments(
        req.params.invoiceId,
        req.user
      );

    return res.status(200).json({
      status: "success",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// FINALIZE INVOICE
// ==================================================

export const finalizeSupplierInvoice = async (
  req,
  res,
  next
) => {
  try {
    const invoice =
      await service.finalizeSupplierInvoice(
        req.params.invoiceId,
        req.user
      );

    return res.status(200).json({
      status: "success",
      message: "Supplier invoice finalized successfully.",
      data: { invoice },
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// REOPEN INVOICE
// ==================================================

export const reopenSupplierInvoice = async (
  req,
  res,
  next
) => {
  try {
    const invoice =
      await service.reopenSupplierInvoice(
        req.params.invoiceId,
        req.body.reason,
        req.user
      );

    return res.status(200).json({
      status: "success",
      message:
        "Supplier invoice reopened successfully. Existing payment records have been preserved.",
      data: { invoice },
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// VOID INVOICE
// ==================================================

export const voidSupplierInvoice = async (
  req,
  res,
  next
) => {
  try {
    const invoice =
      await service.voidSupplierInvoice(
        req.params.invoiceId,
        req.body.reason,
        req.user
      );

    return res.status(200).json({
      status: "success",
      message: "Supplier invoice voided successfully.",
      data: { invoice },
    });
  } catch (error) {
    return next(error);
  }
};

// ==================================================
// REFRESH SUPPLIER INVOICE TOTALS
// ==================================================

export const refreshInvoiceTotals = async (
  req,
  res,
  next
) => {
  try {
    const invoice =
      await service.refreshSupplierInvoiceTotals(
        req.params.invoiceId,
        req.user
      );

    return res.status(200).json({
      status: "success",
      data: { invoice },
    });
  } catch (error) {
    next(error);
  }
};
