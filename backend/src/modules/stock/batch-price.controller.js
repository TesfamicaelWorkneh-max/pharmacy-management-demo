
import * as batchPriceService from "./batch-price.service.js";

// --------------------------------------------------
// UPDATE BATCH SELLING PRICES
// --------------------------------------------------

export const updateBatchPrices = async (req, res, next) => {
  try {
    const result = await batchPriceService.updateBatchPrices(
      req.params.batchId,
      req.body,
      req.user
    );

    res.status(200).json({
      status: "success",
      message: "Batch selling prices updated successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET CURRENT BATCH SELLING PRICES
// --------------------------------------------------

export const getCurrentBatchPrices = async (req, res, next) => {
  try {
    const result =
      await batchPriceService.getCurrentBatchPrices(
        req.params.batchId
      );

    res.status(200).json({
      status: "success",
      message: "Current batch selling prices retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET BATCH PRICE HISTORY
// --------------------------------------------------

export const getBatchPriceHistory = async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    const result = await batchPriceService.getBatchPriceHistory(
      req.params.batchId,
      {
        page,
        limit,
      }
    );

    res.status(200).json({
      status: "success",
      message: "Batch price history retrieved successfully.",
      results: result.history.length,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
