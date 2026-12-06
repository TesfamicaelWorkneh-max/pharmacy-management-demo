
import * as subcategoryService from "./subcategory.service.js";

// Create a subcategory.
export const createSubcategory = async (req, res, next) => {
  try {
    const subcategory = await subcategoryService.createSubcategory(req.body);

    res.status(201).json({
      status: "success",
      message: "Subcategory created successfully.",
      data: {
        subcategory,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get all subcategories.
export const getAllSubcategories = async (req, res, next) => {
  try {
    const subcategories = await subcategoryService.getAllSubcategories({
      categoryId: req.query.categoryId,
    });

    res.status(200).json({
      status: "success",
      results: subcategories.length,
      data: {
        subcategories,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get one subcategory.
export const getSubcategoryById = async (req, res, next) => {
  try {
    const subcategory = await subcategoryService.getSubcategoryById(
      req.params.id
    );

    res.status(200).json({
      status: "success",
      data: {
        subcategory,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Update a subcategory.
export const updateSubcategory = async (req, res, next) => {
  try {
    const subcategory = await subcategoryService.updateSubcategory(
      req.params.id,
      req.body
    );

    res.status(200).json({
      status: "success",
      message: "Subcategory updated successfully.",
      data: {
        subcategory,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Delete a subcategory.
export const deleteSubcategory = async (req, res, next) => {
  try {
    await subcategoryService.deleteSubcategory(req.params.id);

    res.status(204).json({
      status: "success",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};
