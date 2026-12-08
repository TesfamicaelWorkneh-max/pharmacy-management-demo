
import * as inventoryService from "./inventory.service.js";

// Financial fields visible only to MANAGER.
const FINANCIAL_FIELDS = new Set([
  "purchasePrice",
  "physicalInventoryValue",
  "sellableInventoryValue",
]);

// Remove management-level financial fields from API responses.
const filterFinancialFields = (data, role) => {
  if (role === "MANAGER") {
    return data;
  }

  return JSON.parse(
    JSON.stringify(data, (key, value) => {
      if (FINANCIAL_FIELDS.has(key)) {
        return undefined;
      }

      return value;
    })
  );
};

// Retrieve inventory for all products.
export const getAllInventory = async (req, res, next) => {
  try {
    const products = await inventoryService.getAllInventory();

    const filteredProducts = filterFinancialFields(
      products,
      req.user.role
    );

    return res.status(200).json({
      status: "success",
      results: filteredProducts.length,
      data: {
        products: filteredProducts,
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

    const filteredSummary = filterFinancialFields(
      summary,
      req.user.role
    );

    return res.status(200).json({
      status: "success",
      data: {
        summary: filteredSummary,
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

    const filteredProduct = filterFinancialFields(
      product,
      req.user.role
    );

    return res.status(200).json({
      status: "success",
      data: {
        product: filteredProduct,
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

    const filteredBatches = filterFinancialFields(
      batches,
      req.user.role
    );

    return res.status(200).json({
      status: "success",
      results: filteredBatches.length,
      data: {
        batches: filteredBatches,
      },
    });
  } catch (error) {
    next(error);
  }
};
