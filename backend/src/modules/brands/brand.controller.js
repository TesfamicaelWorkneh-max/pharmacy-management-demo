
import * as brandService from "./brand.service.js";

// --------------------------------------------------
// CREATE BRAND
// --------------------------------------------------

export const createBrand = async (req, res, next) => {
  try {
    const brand = await brandService.createBrand(req.body);

    return res.status(201).json({
      status: "success",
      message: "Brand created successfully.",
      data: { brand },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET ALL BRANDS
// --------------------------------------------------

export const getAllBrands = async (req, res, next) => {
  try {
    const result = await brandService.getAllBrands(req.query);

    // Legacy lookup response.
    if (Array.isArray(result)) {
      return res.status(200).json({
        status: "success",
        results: result.length,
        data: {
          brands: result,
        },
      });
    }

    // Paginated management response.
    return res.status(200).json({
      status: "success",
      results: result.pagination.totalRecords,
      data: {
        brands: result.brands,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET BRAND BY ID
// --------------------------------------------------

export const getBrandById = async (req, res, next) => {
  try {
    const brand = await brandService.getBrandById(req.params.id);

    return res.status(200).json({
      status: "success",
      data: { brand },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE BRAND
// --------------------------------------------------

export const updateBrand = async (req, res, next) => {
  try {
    const brand = await brandService.updateBrand(
      req.params.id,
      req.body
    );

    return res.status(200).json({
      status: "success",
      message: "Brand updated successfully.",
      data: { brand },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// DELETE BRAND
// --------------------------------------------------

export const deleteBrand = async (req, res, next) => {
  try {
    await brandService.deleteBrand(req.params.id);

    return res.status(204).json({
      status: "success",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// DEACTIVATE BRAND
// --------------------------------------------------

export const deactivateBrand = async (req, res, next) => {
  try {
    const brand = await brandService.deactivateBrand(req.params.id);

    return res.status(200).json({
      status: "success",
      message: "Brand deactivated successfully.",
      data: { brand },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// ACTIVATE BRAND
// --------------------------------------------------

export const activateBrand = async (req, res, next) => {
  try {
    const brand = await brandService.activateBrand(req.params.id);

    return res.status(200).json({
      status: "success",
      message: "Brand activated successfully.",
      data: { brand },
    });
  } catch (error) {
    next(error);
  }
};
