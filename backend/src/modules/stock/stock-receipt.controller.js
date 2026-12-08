
import * as stockReceiptService from "./stock-receipt.service.js";

// --------------------------------------------------
// GET ALL STOCK RECEIPTS
// --------------------------------------------------

export const getAllStockReceipts = async (req, res, next) => {
  try {
    const receipts = await stockReceiptService.getAllStockReceipts();

    return res.status(200).json({
      status: "success",
      results: receipts.length,
      data: {
        receipts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET STOCK RECEIPT BY ID
// --------------------------------------------------

export const getStockReceiptById = async (req, res, next) => {
  try {
    const receipt = await stockReceiptService.getStockReceiptById(
      req.params.receiptId
    );

    return res.status(200).json({
      status: "success",
      data: {
        receipt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// CREATE STOCK RECEIPT
// --------------------------------------------------

export const createStockReceipt = async (req, res, next) => {
  try {
    const receipt = await stockReceiptService.createStockReceipt(
      req.body,
      req.user.id
    );

    return res.status(201).json({
      status: "success",
      message: "Stock receipt created successfully.",
      data: {
        receipt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE DRAFT STOCK RECEIPT
// --------------------------------------------------

export const updateStockReceipt = async (req, res, next) => {
  try {
    const receipt = await stockReceiptService.updateStockReceipt(
      req.params.receiptId,
      req.body
    );

    return res.status(200).json({
      status: "success",
      message: "Stock receipt updated successfully.",
      data: {
        receipt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// POST STOCK RECEIPT
// --------------------------------------------------

export const postStockReceipt = async (req, res, next) => {
  try {
    const receipt = await stockReceiptService.postStockReceipt(
      req.params.receiptId,
      req.user.id
    );

    return res.status(200).json({
      status: "success",
      message: "Stock receipt posted successfully.",
      data: {
        receipt,
      },
    });
  } catch (error) {
    next(error);
  }
};
