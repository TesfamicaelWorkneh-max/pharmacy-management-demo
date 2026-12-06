
import { prisma } from "../../config/database.js";

// Create a category.
export const create = async (data, db = prisma) => {
  return db.category.create({
    data,
  });
};

// Retrieve all categories.
export const findAll = async (db = prisma) => {
  return db.category.findMany({
    orderBy: {
      name: "asc",
    },
    include: {
      _count: {
        select: {
          subcategories: true,
        },
      },
    },
  });
};

// Retrieve one category.
export const findById = async (id, db = prisma) => {
  return db.category.findUnique({
    where: { id },
    include: {
      subcategories: {
        orderBy: {
          name: "asc",
        },
      },
      _count: {
        select: {
          subcategories: true,
        },
      },
    },
  });
};

// Find a category by name.
export const findByName = async (name, db = prisma) => {
  return db.category.findUnique({
    where: { name },
  });
};

// Update a category.
export const update = async (id, data, db = prisma) => {
  return db.category.update({
    where: { id },
    data,
  });
};

// Delete a category.
export const deleteById = async (id, db = prisma) => {
  return db.category.delete({
    where: { id },
  });
};

// Lock a category row inside a transaction.
export const lockCategory = async (categoryId, db) => {
  return db.$queryRaw`
    SELECT "id"
    FROM "Category"
    WHERE "id" = ${categoryId}
    FOR UPDATE
  `;
};
