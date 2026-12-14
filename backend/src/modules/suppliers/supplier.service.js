
import * as supplierRepository from "./supplier.repository.js";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// DUPLICATE NAME CHECK
// --------------------------------------------------

const ensureUniqueSupplierName = async (
  name,
  currentSupplierId = null
) => {
  const existingSupplier =
    await supplierRepository.findSupplierByName(name);

  if (
    existingSupplier &&
    existingSupplier.id !== currentSupplierId
  ) {
    throw new AppError(
      "A supplier with this name already exists.",
      409
    );
  }
};

// --------------------------------------------------
// CREATE SUPPLIER
// --------------------------------------------------

export const createSupplier = async (supplierData) => {
  await ensureUniqueSupplierName(supplierData.name);

  try {
    return await supplierRepository.createSupplier(supplierData);
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError(
        "A supplier with this name already exists.",
        409
      );
    }

    throw error;
  }
};

// --------------------------------------------------
// GET ALL SUPPLIERS
// --------------------------------------------------

export const getAllSuppliers = async (includeInactive = false) => {
  return supplierRepository.findAllSuppliers({
    includeInactive,
  });
};

// --------------------------------------------------
// GET SUPPLIER BY ID
// --------------------------------------------------

export const getSupplierById = async (supplierId) => {
  const supplier = await supplierRepository.findSupplierById(
    supplierId
  );

  if (!supplier) {
    throw new AppError("Supplier not found.", 404);
  }

  return supplier;
};

// --------------------------------------------------
// UPDATE SUPPLIER
// --------------------------------------------------

export const updateSupplier = async (
  supplierId,
  supplierData
) => {
  const existingSupplier =
    await supplierRepository.findSupplierById(supplierId);

  if (!existingSupplier) {
    throw new AppError("Supplier not found.", 404);
  }

  if (supplierData.name !== undefined) {
    await ensureUniqueSupplierName(
      supplierData.name,
      supplierId
    );
  }

  try {
    return await supplierRepository.updateSupplier(
      supplierId,
      supplierData
    );
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError(
        "A supplier with this name already exists.",
        409
      );
    }

    throw error;
  }
};

// --------------------------------------------------
// ACTIVATE / DEACTIVATE
// --------------------------------------------------

const changeSupplierStatus = async (supplierId, isActive) => {
  const supplier = await supplierRepository.findSupplierById(
    supplierId
  );

  if (!supplier) {
    throw new AppError("Supplier not found.", 404);
  }

  if (supplier.isActive === isActive) {
    throw new AppError(
      isActive
        ? "This supplier is already active."
        : "This supplier is already inactive.",
      409
    );
  }

  return supplierRepository.updateSupplierStatus(
    supplierId,
    isActive
  );
};

export const activateSupplier = async (supplierId) => {
  return changeSupplierStatus(supplierId, true);
};

export const deactivateSupplier = async (supplierId) => {
  return changeSupplierStatus(supplierId, false);
};
