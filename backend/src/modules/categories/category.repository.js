
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// CREATE CATEGORY
// --------------------------------------------------

export const create = async (data, db = prisma) => {
  return db.category.create({
    data,
    include: {
      _count: {
        select: {
          products: true,
          subcategories: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// GET ALL CATEGORIES
// --------------------------------------------------

export const findAll = async (db = prisma) => {
  return db.category.findMany({
    orderBy: {
      name: "asc",
    },
    include: {
      _count: {
        select: {
          products: true,
          subcategories: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// GET CATEGORY BY ID
// --------------------------------------------------

export const findById = async (id, db = prisma) => {
  return db.category.findUnique({
    where: { id },
    include: {
      subcategories: {
        orderBy: {
          name: "asc",
        },
        include: {
          _count: {
            select: {
              products: true,
            },
          },
        },
      },
      _count: {
        select: {
          products: true,
          subcategories: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// FIND CATEGORY BY NAME
// --------------------------------------------------

export const findByName = async (name, db = prisma) => {
  return db.category.findUnique({
    where: { name },
  });
};

// --------------------------------------------------
// COUNT PRODUCTS BELONGING TO A CATEGORY
// --------------------------------------------------

export const countProductsByCategory = async (
  categoryId,
  db = prisma
) => {
  return db.product.count({
    where: {
      categoryId,
    },
  });
};

// --------------------------------------------------
// UPDATE CATEGORY
// --------------------------------------------------

export const update = async (id, data, db = prisma) => {
  return db.category.update({
    where: { id },
    data,
    include: {
      _count: {
        select: {
          products: true,
          subcategories: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// DELETE CATEGORY
// --------------------------------------------------

export const deleteById = async (id, db = prisma) => {
  return db.category.delete({
    where: { id },
  });
};

// --------------------------------------------------
// LOCK CATEGORY ROW
// --------------------------------------------------

export const lockCategory = async (categoryId, db) => {
  return db.$queryRaw`
    SELECT "id"
    FROM "Category"
    WHERE "id" = ${categoryId}
    FOR UPDATE
  `;
};
