
import { prisma } from "../../config/database.js";



export const lockBrand = async (brandId, db) => {
  return db.$queryRaw`
    SELECT "id"
    FROM "Brand"
    WHERE "id" = ${brandId}
    FOR UPDATE
  `;
};

// Create a brand.
export const createBrand = async (data, db = prisma) => {
  return db.brand.create({
    data,
  });
};

// Retrieve all brands.
export const findAllBrands = async (db = prisma) => {
  return db.brand.findMany({
    include: {
      _count: {
        select: {
          products: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });
};

// Find a brand by ID.
export const findBrandById = async (brandId, db = prisma) => {
  return db.brand.findUnique({
    where: {
      id: brandId,
    },
    include: {
      _count: {
        select: {
          products: true,
        },
      },
    },
  });
};

// Find a brand by name.
export const findBrandByName = async (name, db = prisma) => {
  return db.brand.findUnique({
    where: {
      name,
    },
  });
};

// Update a brand.
export const updateBrand = async (brandId, data, db = prisma) => {
  return db.brand.update({
    where: {
      id: brandId,
    },
    data,
  });
};

// Delete a brand.
export const deleteBrand = async (brandId, db = prisma) => {
  return db.brand.delete({
    where: {
      id: brandId,
    },
  });
};
