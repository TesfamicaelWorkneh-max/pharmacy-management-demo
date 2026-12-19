
import * as inventoryService from "./inventory.service.js";

// --------------------------------------------------
// EXISTING INVENTORY
// --------------------------------------------------

export const getAllInventory = async (req, res, next) => {
  try {
    const inventory = await inventoryService.getAllInventory();

    res.status(200).json({
      status: "success",
      results: inventory.length,
      data: { inventory },
    });
  } catch (error) {
    next(error);
  }
};

export const getInventoryByProductId = async (req, res, next) => {
  try {
    const inventory =
      await inventoryService.getInventoryByProductId(req.params.id);

    if (!inventory) {
      return res.status(404).json({
        status: "fail",
        message: "Product inventory was not found.",
      });
    }

    res.status(200).json({
      status: "success",
      data: { inventory },
    });
  } catch (error) {
    next(error);
  }
};

export const getInventoryBatchesByProductId = async (
  req,
  res,
  next,
) => {
  try {
    const batches =
      await inventoryService.getInventoryBatchesByProductId(
        req.params.id,
      );

    if (!batches) {
      return res.status(404).json({
        status: "fail",
        message: "Product inventory was not found.",
      });
    }

    res.status(200).json({
      status: "success",
      results: batches.length,
      data: { batches },
    });
  } catch (error) {
    next(error);
  }
};

export const getInventorySummary = async (req, res, next) => {
  try {
    const summary = await inventoryService.getInventorySummary();

    res.status(200).json({
      status: "success",
      data: { summary },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// INVENTORY VALUATION
// --------------------------------------------------

export const getInventoryValuation = async (req, res, next) => {
  try {
    const valuation =
      await inventoryService.getInventoryValuation();

    res.status(200).json({
      status: "success",
      data: { valuation },
    });
  } catch (error) {
    next(error);
  }
};

export const getInventoryValuationByProduct = async (
  req,
  res,
  next,
) => {
  try {
    const report =
      await inventoryService.getInventoryValuationByProduct(
        req.query,
      );

    res.status(200).json({
      status: "success",
      results: report.products.length,
      pagination: report.pagination,
      data: { products: report.products },
    });
  } catch (error) {
    next(error);
  }
};

export const getInventoryValuationByCategory = async (
  req,
  res,
  next,
) => {
  try {
    const report =
      await inventoryService.getInventoryValuationByCategory(
        req.query,
      );

    res.status(200).json({
      status: "success",
      results: report.categories.length,
      pagination: report.pagination,
      data: { categories: report.categories },
    });
  } catch (error) {
    next(error);
  }
};

export const getInventoryValuationByBatch = async (
  req,
  res,
  next,
) => {
  try {
    const report =
      await inventoryService.getInventoryValuationByBatch(
        req.query,
      );

    res.status(200).json({
      status: "success",
      results: report.batches.length,
      pagination: report.pagination,
      data: { batches: report.batches },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// OPERATIONAL REPORTS
// --------------------------------------------------

export const getLowStockReport = async (req, res, next) => {
  try {
    const report =
      await inventoryService.getLowStockReport(req.query);

    res.status(200).json({
      status: "success",
      results: report.products.length,
      pagination: report.pagination,
      data: {
        products: report.products,
        summary: report.summary,
        categories: report.categories,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getExpiryReport = async (req, res, next) => {
  try {
    const report =
      await inventoryService.getExpiryReport(req.query);

    res.status(200).json({
      status: "success",
      results: report.batches.length,
      pagination: report.pagination,
      data: { batches: report.batches },
    });
  } catch (error) {
    next(error);
  }
};

export const getQuarantinedStockReport = async (
  req,
  res,
  next,
) => {
  try {
    const report =
      await inventoryService.getQuarantinedStockReport(
        req.query,
      );

    res.status(200).json({
      status: "success",
      results: report.batches.length,
      pagination: report.pagination,
      data: { batches: report.batches },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// STOCK MOVEMENT REPORTS
// --------------------------------------------------

export const getAllStockMovements = async (req, res, next) => {
  try {
    const report =
      await inventoryService.getAllStockMovements(req.query);

    res.status(200).json({
      status: "success",
      results: report.movements.length,
      pagination: report.pagination,
      data: { movements: report.movements },
    });
  } catch (error) {
    next(error);
  }
};

export const getStockMovementReport = async (
  req,
  res,
  next,
) => {
  try {
    const report =
      await inventoryService.getStockMovementReport(req.query);

    res.status(200).json({
      status: "success",
      results: report.movements.length,
      pagination: report.pagination,
      data: { movements: report.movements },
    });
  } catch (error) {
    next(error);
  }
};

export const getStockMovementSummary = async (
  req,
  res,
  next,
) => {
  try {
    const summary =
      await inventoryService.getStockMovementSummary(req.query);

    res.status(200).json({
      status: "success",
      data: { summary },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// STOCK ADJUSTMENT REPORT
// --------------------------------------------------

export const getStockAdjustmentReport = async (
  req,
  res,
  next,
) => {
  try {
    const report =
      await inventoryService.getStockAdjustmentReport(
        req.query,
      );

    res.status(200).json({
      status: "success",
      results: report.adjustments.length,
      pagination: report.pagination,
      data: { adjustments: report.adjustments },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// STOCK WRITE-OFF REPORT
// --------------------------------------------------

export const getStockWriteOffReport = async (
  req,
  res,
  next,
) => {
  try {
    const report =
      await inventoryService.getStockWriteOffReport(
        req.query,
      );

    res.status(200).json({
      status: "success",
      results: report.writeOffs.length,
      pagination: report.pagination,
      data: { writeOffs: report.writeOffs },
    });
  } catch (error) {
    next(error);
  }
};
