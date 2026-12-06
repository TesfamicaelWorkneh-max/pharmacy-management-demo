
import * as productService from "./product.service.js";

// Create a new product.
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

// Retrieve all products.
export const getAllProducts = async (req, res, next) => {
  try {
    const products = await productService.getAllProducts();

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

// Retrieve a product by ID.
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

// Update product information.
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

// Deactivate a product.
export const deactivateProduct = async (req, res, next) => {
  try {
    await productService.deactivateProduct(req.params.id);

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
};



// Add a packaging unit to a product.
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

// Update a product packaging unit.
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

// Soft-deactivate a product packaging unit.
export const deactivateProductUnit = async (req, res, next) => {
  try {
    await productService.deactivateProductUnit(
      req.params.id,
      req.params.unitId
    );

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
};
// Reactivate a previously deactivated product unit.
export const reactivateProductUnit = async (req, res, next) => {
  try {
    const unit = await productService.reactivateProductUnit(
      req.params.id,
      req.params.unitId
    );

    return res.status(200).json({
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