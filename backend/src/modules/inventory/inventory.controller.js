
import * as inventoryService from "./inventory.service.js";

// Retrieve inventory for all products.
export const getAllInventory = async (req, res, next) => {
  try {
    const products = await inventoryService.getAllInventory();

    return res.status(200).json({
      status: "success",
      results: products.length,
      data: {
        products,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve inventory summary.
export const getInventorySummary = async (req, res, next) => {
  try {
    const summary = await inventoryService.getInventorySummary();

    return res.status(200).json({
      status: "success",
      data: {
        summary,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve inventory for one product.
export const getInventoryByProductId = async (req, res, next) => {
  try {
    const product = await inventoryService.getInventoryByProductId(
      req.params.id
    );

    if (!product) {
      return res.status(404).json({
        status: "fail",
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      status: "success",
      data: {
        product,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve inventory batches for one product.
export const getInventoryBatchesByProductId = async (
  req,
  res,
  next
) => {
  try {
    const batches =
      await inventoryService.getInventoryBatchesByProductId(
        req.params.id
      );

    if (!batches) {
      return res.status(404).json({
        status: "fail",
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      status: "success",
      results: batches.length,
      data: {
        batches,
      },
    });
  } catch (error) {
    next(error);
  }
};
