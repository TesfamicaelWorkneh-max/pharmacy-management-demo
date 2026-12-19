
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// LOCK BRAND
// --------------------------------------------------

export const lockBrand = async (brandId, db) => {
  return db.$queryRaw`
    SELECT "id"
    FROM "Brand"
    WHERE "id" = ${brandId}
    FOR UPDATE
  `;
};

// --------------------------------------------------
// CREATE BRAND
// --------------------------------------------------

export const createBrand = async (data, db = prisma) => {
  return db.brand.create({
    data,
  });
};

// --------------------------------------------------
// GET ALL BRANDS — LEGACY LOOKUP
// --------------------------------------------------

export const findAllBrands = async (db = prisma) => {
  return db.brand.findMany({
    include: {
      _count: {
        select: {
          products: true,
        },
      },
    },
    orderBy: [
      { name: "asc" },
      { id: "asc" },
    ],
  });
};

// --------------------------------------------------
// GET BRANDS — PAGINATED
// --------------------------------------------------

export const findAllBrandsPaginated = async (
  { skip, take, search, status },
  db = prisma
) => {
  const where = {};

  if (search) {
    where.name = {
      contains: search,
      mode: "insensitive",
    };
  }

  if (status === "ACTIVE") {
    where.isActive = true;
  } else if (status === "INACTIVE") {
    where.isActive = false;
  }

  const [brands, totalRecords] = await Promise.all([
    db.brand.findMany({
      where,
      skip,
      take,
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: [
        { name: "asc" },
        { id: "asc" },
      ],
    }),

    db.brand.count({ where }),
  ]);

  return {
    brands,
    totalRecords,
  };
};

// --------------------------------------------------
// FIND BRAND BY ID
// --------------------------------------------------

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

// --------------------------------------------------
// FIND BRAND BY NAME
// --------------------------------------------------

export const findBrandByName = async (name, db = prisma) => {
  return db.brand.findUnique({
    where: {
      name,
    },
  });
};

// --------------------------------------------------
// UPDATE BRAND
// --------------------------------------------------

export const updateBrand = async (brandId, data, db = prisma) => {
  return db.brand.update({
    where: {
      id: brandId,
    },
    data,
  });
};

// --------------------------------------------------
// DELETE BRAND
// --------------------------------------------------

export const deleteBrand = async (brandId, db = prisma) => {
  return db.brand.delete({
    where: {
      id: brandId,
    },
  });
};
