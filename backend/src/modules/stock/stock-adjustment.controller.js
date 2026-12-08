
import * as stockAdjustmentService from "./stock-adjustment.service.js";

// --------------------------------------------------
// GET ALL STOCK ADJUSTMENTS
// --------------------------------------------------

export const getAllStockAdjustments = async (req, res, next) => {
  try {
    const adjustments =
      await stockAdjustmentService.getAllStockAdjustments();

    return res.status(200).json({
      status: "success",
      results: adjustments.length,
      data: {
        adjustments,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET STOCK ADJUSTMENT BY ID
// --------------------------------------------------

export const getStockAdjustmentById = async (req, res, next) => {
  try {
    const adjustment =
      await stockAdjustmentService.getStockAdjustmentById(
        req.params.adjustmentId
      );

    return res.status(200).json({
      status: "success",
      data: {
        adjustment,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// CREATE STOCK ADJUSTMENT
// --------------------------------------------------

export const createStockAdjustment = async (req, res, next) => {
  try {
    const adjustment =
      await stockAdjustmentService.createStockAdjustment(
        req.body,
        req.user.id
      );

    return res.status(201).json({
      status: "success",
      message: "Stock adjustment created successfully.",
      data: {
        adjustment,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE DRAFT STOCK ADJUSTMENT
// --------------------------------------------------

export const updateStockAdjustment = async (req, res, next) => {
  try {
    const adjustment =
      await stockAdjustmentService.updateStockAdjustment(
        req.params.adjustmentId,
        req.body
      );

    return res.status(200).json({
      status: "success",
      message: "Stock adjustment updated successfully.",
      data: {
        adjustment,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// POST STOCK ADJUSTMENT
// --------------------------------------------------

export const postStockAdjustment = async (req, res, next) => {
  try {
    const adjustment =
      await stockAdjustmentService.postStockAdjustment(
        req.params.adjustmentId,
        req.user.id
      );

    return res.status(200).json({
      status: "success",
      message: "Stock adjustment posted successfully.",
      data: {
        adjustment,
      },
    });
  } catch (error) {
    next(error);
  }
};
