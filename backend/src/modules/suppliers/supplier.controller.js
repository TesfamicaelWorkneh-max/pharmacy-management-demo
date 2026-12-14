
import * as supplierService from "./supplier.service.js";

// --------------------------------------------------
// GET ALL SUPPLIERS
// --------------------------------------------------

export const getAllSuppliers = async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === "true";

    const suppliers = await supplierService.getAllSuppliers(
      includeInactive
    );

    return res.status(200).json({
      status: "success",
      results: suppliers.length,
      data: {
        suppliers,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET SUPPLIER BY ID
// --------------------------------------------------

export const getSupplierById = async (req, res, next) => {
  try {
    const supplier = await supplierService.getSupplierById(
      req.params.supplierId
    );

    return res.status(200).json({
      status: "success",
      data: {
        supplier,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// CREATE SUPPLIER
// --------------------------------------------------

export const createSupplier = async (req, res, next) => {
  try {
    const supplier = await supplierService.createSupplier(
      req.body
    );

    return res.status(201).json({
      status: "success",
      message: "Supplier created successfully.",
      data: {
        supplier,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE SUPPLIER
// --------------------------------------------------

export const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await supplierService.updateSupplier(
      req.params.supplierId,
      req.body
    );

    return res.status(200).json({
      status: "success",
      message: "Supplier updated successfully.",
      data: {
        supplier,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// ACTIVATE SUPPLIER
// --------------------------------------------------

export const activateSupplier = async (req, res, next) => {
  try {
    const supplier = await supplierService.activateSupplier(
      req.params.supplierId
    );

    return res.status(200).json({
      status: "success",
      message: "Supplier activated successfully.",
      data: {
        supplier,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// DEACTIVATE SUPPLIER
// --------------------------------------------------

export const deactivateSupplier = async (req, res, next) => {
  try {
    const supplier = await supplierService.deactivateSupplier(
      req.params.supplierId
    );

    return res.status(200).json({
      status: "success",
      message: "Supplier deactivated successfully.",
      data: {
        supplier,
      },
    });
  } catch (error) {
    next(error);
  }
};
