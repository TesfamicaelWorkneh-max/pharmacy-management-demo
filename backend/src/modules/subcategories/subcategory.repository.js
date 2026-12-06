
import { prisma } from "../../config/database.js";



export const lockSubcategory = async (subcategoryId, db) => {
  return db.$queryRaw`
    SELECT "id"
    FROM "Subcategory"
    WHERE "id" = ${subcategoryId}
    FOR UPDATE
  `;
};

// Create a subcategory.
export const createSubcategory = async (data, db = prisma) => {
  return db.subcategory.create({
    data,
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};

// Retrieve all subcategories.
export const findAllSubcategories = async (
  { categoryId } = {},
  db = prisma
) => {
  return db.subcategory.findMany({
    where: categoryId ? { categoryId } : {},
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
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

// Find a subcategory by ID.
export const findSubcategoryById = async (subcategoryId, db = prisma) => {
  return db.subcategory.findUnique({
    where: {
      id: subcategoryId,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: {
          products: true,
        },
      },
    },
  });
};

// Find a subcategory by name within a specific category.
export const findSubcategoryByName = async (
  categoryId,
  name,
  db = prisma
) => {
  return db.subcategory.findUnique({
    where: {
      categoryId_name: {
        categoryId,
        name,
      },
    },
  });
};

// Update a subcategory.
export const updateSubcategory = async (
  subcategoryId,
  data,
  db = prisma
) => {
  return db.subcategory.update({
    where: {
      id: subcategoryId,
    },
    data,
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};

// Delete a subcategory.
export const deleteSubcategory = async (subcategoryId, db = prisma) => {
  return db.subcategory.delete({
    where: {
      id: subcategoryId,
    },
  });
};
// Find a parent category by ID.

export const findCategoryById = async (categoryId, db = prisma) => {
  return db.category.findUnique({
    where: { id: categoryId },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  });
};

