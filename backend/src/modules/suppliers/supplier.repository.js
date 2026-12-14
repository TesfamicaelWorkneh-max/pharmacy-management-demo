
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// CREATE
// --------------------------------------------------

export const createSupplier = async (supplierData, db = prisma) => {
  return db.supplier.create({
    data: supplierData,
  });
};

// --------------------------------------------------
// QUERIES
// --------------------------------------------------

export const findAllSuppliers = async (
  { includeInactive = false } = {},
  db = prisma
) => {
  return db.supplier.findMany({
    where: includeInactive ? {} : { isActive: true },
    include: {
      _count: {
        select: {
          stockReceipts: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });
};

export const findSupplierById = async (supplierId, db = prisma) => {
  return db.supplier.findUnique({
    where: {
      id: supplierId,
    },
    include: {
      _count: {
        select: {
          stockReceipts: true,
        },
      },
    },
  });
};

export const findSupplierByName = async (name, db = prisma) => {
  return db.supplier.findFirst({
    where: {
      name: {
        equals: name,
        mode: "insensitive",
      },
    },
  });
};
// --------------------------------------------------
// UPDATE
// --------------------------------------------------

export const updateSupplier = async (
  supplierId,
  supplierData,
  db = prisma
) => {
  return db.supplier.update({
    where: {
      id: supplierId,
    },
    data: supplierData,
  });
};

// --------------------------------------------------
// ACTIVATE / DEACTIVATE
// --------------------------------------------------

export const updateSupplierStatus = async (
  supplierId,
  isActive,
  db = prisma
) => {
  return db.supplier.update({
    where: {
      id: supplierId,
    },
    data: {
      isActive,
    },
  });
};
