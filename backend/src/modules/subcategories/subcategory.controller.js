import * as subcategoryService from "./subcategory.service.js";

// --------------------------------------------------
// CREATE SUBCATEGORY
// --------------------------------------------------

export const createSubcategory = async (req, res, next) => {
  try {
    const subcategory =
      await subcategoryService.createSubcategory(req.body);

    return res.status(201).json({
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

// --------------------------------------------------
// GET ALL SUBCATEGORIES
// --------------------------------------------------

export const getAllSubcategories = async (req, res, next) => {
  try {
    const subcategories =
      await subcategoryService.getAllSubcategories(
        req.validatedQuery ?? {}
      );

    return res.status(200).json({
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

// --------------------------------------------------
// GET SUBCATEGORY BY ID
// --------------------------------------------------

export const getSubcategoryById = async (req, res, next) => {
  try {
    const subcategory =
      await subcategoryService.getSubcategoryById(req.params.id);

    return res.status(200).json({
      status: "success",
      data: {
        subcategory,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE SUBCATEGORY
// --------------------------------------------------

export const updateSubcategory = async (req, res, next) => {
  try {
    const subcategory =
      await subcategoryService.updateSubcategory(
        req.params.id,
        req.body
      );

    return res.status(200).json({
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

// --------------------------------------------------
// DEACTIVATE SUBCATEGORY
// --------------------------------------------------

export const deactivateSubcategory = async (req, res, next) => {
  try {
    const subcategory =
      await subcategoryService.deactivateSubcategory(req.params.id);

    return res.status(200).json({
      status: "success",
      message: "Subcategory deactivated successfully.",
      data: {
        subcategory,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// ACTIVATE SUBCATEGORY
// --------------------------------------------------

export const activateSubcategory = async (req, res, next) => {
  try {
    const subcategory =
      await subcategoryService.activateSubcategory(req.params.id);

    return res.status(200).json({
      status: "success",
      message: "Subcategory activated successfully.",
      data: {
        subcategory,
      },
    });
  } catch (error) {
    next(error);
  }
};