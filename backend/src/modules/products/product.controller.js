
import * as productService from "./product.service.js";

// --------------------------------------------------
// CREATE PRODUCT
// --------------------------------------------------

export const createProduct = async (req, res, next) => {
  try {
    const product = await productService.createProduct(req.body);

    return res.status(201).json({
      status: "success",
      message: "Product created successfully.",
      data: {
        product,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET ALL PRODUCTS
// --------------------------------------------------

export const getAllProducts = async (req, res, next) => {
  try {
    const result = await productService.getAllProducts(
      req.validatedQuery
    );

    return res.status(200).json({
      status: "success",
      results: result.products.length,
      pagination: result.pagination,
      data: {
        products: result.products,
      },
    });
  } catch (error) {
    next(error);
  }
};
// --------------------------------------------------
// GET ALL PRODUCTS WITHOUT PAGINATION
// --------------------------------------------------

export const getAllProductsWithoutPagination = async (
  req,
  res,
  next
) => {
  try {
    const products =
      await productService.getAllProductsWithoutPagination();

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
// --------------------------------------------------
// GET PRODUCT BY ID
// --------------------------------------------------

export const getProductById = async (req, res, next) => {
  try {
    const product = await productService.getProductById(
      req.params.id
    );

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

// --------------------------------------------------
// UPDATE PRODUCT
// --------------------------------------------------

export const updateProduct = async (req, res, next) => {
  try {
    const product = await productService.updateProduct(
      req.params.id,
      req.body
    );

    return res.status(200).json({
      status: "success",
      message: "Product updated successfully.",
      data: {
        product,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// DEACTIVATE PRODUCT
// --------------------------------------------------

export const deactivateProduct = async (req, res, next) => {
  try {
    await productService.deactivateProduct(req.params.id);

    return res.status(200).json({
      status: "success",
      message: "Product deactivated successfully.",
    });
  } catch (error) {
    next(error);
  }
};
// --------------------------------------------------
// REACTIVATE PRODUCT
// --------------------------------------------------

export const reactivateProduct = async (req, res, next) => {
  try {
    const product = await productService.reactivateProduct(
      req.params.id
    );

    return res.status(200).json({
      status: "success",
      message: "Product reactivated successfully.",
      data: {
        product,
      },
    });
  } catch (error) {
    next(error);
  }
};
// --------------------------------------------------
// CREATE PRODUCT UNIT
// --------------------------------------------------

export const createProductUnit = async (req, res, next) => {
  try {
    const unit = await productService.createProductUnit(
      req.params.id,
      req.body
    );

    return res.status(201).json({
      status: "success",
      message: "Product unit created successfully.",
      data: {
        unit,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE PRODUCT UNIT
// --------------------------------------------------

export const updateProductUnit = async (req, res, next) => {
  try {
    const unit = await productService.updateProductUnit(
      req.params.id,
      req.params.unitId,
      req.body
    );

    return res.status(200).json({
      status: "success",
      message: "Product unit updated successfully.",
      data: {
        unit,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// DEACTIVATE PRODUCT UNIT
// --------------------------------------------------

export const deactivateProductUnit = async (req, res, next) => {
  try {
    await productService.deactivateProductUnit(
      req.params.id,
      req.params.unitId
    );

    return res.status(200).json({
      status: "success",
      message: "Product unit deactivated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// REACTIVATE PRODUCT UNIT
// --------------------------------------------------

// --------------------------------------------------
// REACTIVATE PRODUCT UNIT
// --------------------------------------------------

export const reactivateProductUnit = async (req, res, next) => {
  try {
    const { id: productId, unitId } = req.params;

    const unit = await productService.reactivateProductUnit(
      productId,
      unitId
    );

    res.status(200).json({
      status: "success",
      message: "Product unit reactivated successfully.",
      data: {
        unit,
      },
    });
  } catch (error) {
    next(error);
  }
};