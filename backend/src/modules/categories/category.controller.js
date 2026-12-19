
import * as categoryService from "./category.service.js";

// --------------------------------------------------
// CREATE CATEGORY
// --------------------------------------------------

export const createCategory = async (req, res) => {
  const category = await categoryService.createCategory(req.body);

  return res.status(201).json({
    success: true,
    message: "Category created successfully.",
    data: category,
  });
};

// --------------------------------------------------
// GET ALL CATEGORIES
// --------------------------------------------------

export const getAllCategories = async (req, res) => {
  const result = await categoryService.getAllCategories(req.query);

  // Original lookup response for existing dropdown consumers.
  if (Array.isArray(result)) {
    return res.status(200).json({
      success: true,
      results: result.length,
      data: result,
    });
  }

  // Paginated management response.
  return res.status(200).json({
    success: true,
    results: result.pagination.totalRecords,
    data: {
      categories: result.categories,
      pagination: result.pagination,
    },
  });
};

// --------------------------------------------------
// GET CATEGORY BY ID
// --------------------------------------------------

export const getCategoryById = async (req, res) => {
  const category = await categoryService.getCategoryById(
    req.params.id
  );

  return res.status(200).json({
    success: true,
    data: category,
  });
};

// --------------------------------------------------
// UPDATE CATEGORY
// --------------------------------------------------

export const updateCategory = async (req, res) => {
  const category = await categoryService.updateCategory(
    req.params.id,
    req.body
  );

  return res.status(200).json({
    success: true,
    message: "Category updated successfully.",
    data: category,
  });
};

// --------------------------------------------------
// DEACTIVATE CATEGORY
// --------------------------------------------------

export const deactivateCategory = async (req, res) => {
  const category = await categoryService.deactivateCategory(
    req.params.id
  );

  return res.status(200).json({
    success: true,
    message: "Category deactivated successfully.",
    data: category,
  });
};

// --------------------------------------------------
// ACTIVATE CATEGORY
// --------------------------------------------------

export const activateCategory = async (req, res) => {
  const category = await categoryService.activateCategory(
    req.params.id
  );

  return res.status(200).json({
    success: true,
    message: "Category activated successfully.",
    data: category,
  });
};
