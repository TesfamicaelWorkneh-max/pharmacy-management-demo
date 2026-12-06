import * as brandService from "./brand.service.js";

// Create a brand.
export const createBrand = async (req, res, next) => {
  try {
    const brand = await brandService.createBrand(req.body);

    res.status(201).json({
      status: "success",
      message: "Brand created successfully.",
      data: { brand },
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve all brands.
export const getAllBrands = async (req, res, next) => {
  try {
    const brands = await brandService.getAllBrands();

    res.status(200).json({
      status: "success",
      results: brands.length,
      data: { brands },
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve one brand.
export const getBrandById = async (req, res, next) => {
  try {
    const brand = await brandService.getBrandById(req.params.id);

    res.status(200).json({
      status: "success",
      data: { brand },
    });
  } catch (error) {
    next(error);
  }
};

// Update a brand.
export const updateBrand = async (req, res, next) => {
  try {
    const brand = await brandService.updateBrand(
      req.params.id,
      req.body
    );

    res.status(200).json({
      status: "success",
      message: "Brand updated successfully.",
      data: { brand },
    });
  } catch (error) {
    next(error);
  }
};

// Delete a brand.
export const deleteBrand = async (req, res, next) => {
  try {
    await brandService.deleteBrand(req.params.id);

    res.status(204).json({
      status: "success",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};