import { prisma } from "../../config/database.js";

// --------------------------------------------------
// LOCK SUBCATEGORY
// --------------------------------------------------

export const lockSubcategory = async (subcategoryId, db) => {
  return db.$queryRaw`
    SELECT "id"
    FROM "Subcategory"
    WHERE "id" = ${subcategoryId}
    FOR UPDATE
  `;
};

// --------------------------------------------------
// CREATE SUBCATEGORY
// --------------------------------------------------

export const createSubcategory = async (data, db = prisma) => {
  return db.subcategory.create({
    data,
    include: {
      category: {
        select: {
          id: true,
          name: true,
          productProfile: true,
          isActive: true,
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

// --------------------------------------------------
// GET ALL SUBCATEGORIES
// --------------------------------------------------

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
          productProfile: true,
          isActive: true,
        },
      },
      _count: {
        select: {
          products: true,
        },
      },
    },
    orderBy: [
      { category: { name: "asc" } },
      { name: "asc" },
    ],
  });
};
export const findAllSubcategoriesPaginated = async (
  {
    skip,
    take,
    categoryId,
    search,
    status,
  },
  db = prisma,
) => {
  const where = {};

  if (categoryId) {
    where.categoryId = categoryId;
  }

  if (search) {
    where.OR = [
      {
        name: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        category: {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
      },
    ];
  }

  if (status === "ACTIVE") {
    where.isActive = true;
  } else if (status === "INACTIVE") {
    where.isActive = false;
  }

  const [subcategories, totalRecords] = await Promise.all([
    db.subcategory.findMany({
      where,
      skip,
      take,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            isActive: true,
          },
        },
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: [
        { category: { name: "asc" } },
        { name: "asc" },
        { id: "asc" },
      ],
    }),

    db.subcategory.count({ where }),
  ]);

  return {
    subcategories,
    totalRecords,
  };
};
// --------------------------------------------------
// GET SUBCATEGORY BY ID
// --------------------------------------------------

export const findSubcategoryById = async (
  subcategoryId,
  db = prisma
) => {
  return db.subcategory.findUnique({
    where: {
      id: subcategoryId,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          productProfile: true,
          isActive: true,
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

// --------------------------------------------------
// FIND SUBCATEGORY BY NAME
// --------------------------------------------------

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

// --------------------------------------------------
// UPDATE SUBCATEGORY
// --------------------------------------------------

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
          productProfile: true,
          isActive: true,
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

// --------------------------------------------------
// DELETE SUBCATEGORY
// --------------------------------------------------

export const deleteSubcategory = async (
  subcategoryId,
  db = prisma
) => {
  return db.subcategory.delete({
    where: {
      id: subcategoryId,
    },
  });
};

// --------------------------------------------------
// FIND PARENT CATEGORY
// --------------------------------------------------

export const findCategoryById = async (
  categoryId,
  db = prisma
) => {
  return db.category.findUnique({
    where: {
      id: categoryId,
    },
    select: {
      id: true,
      name: true,
      productProfile: true,
      isActive: true,
    },
  });
};


/**
 * Get product IDs assigned to a subcategory in deterministic order.
 */
export const findProductIdsBySubcategoryId = async (
  subcategoryId,
  db = prisma
) => {
  const products = await db.product.findMany({
    where: { subcategoryId },
    select: { id: true },
    orderBy: { id: "asc" },
  });

  return products.map((product) => product.id);
};

/**
 * Update the direct category relation for all products
 * assigned to a subcategory.
 *
 * The caller must lock the affected product rows first.
 */
export const updateProductsCategoryBySubcategoryId = async (
  subcategoryId,
  categoryId,
  db = prisma
) => {
  return db.product.updateMany({
    where: { subcategoryId },
    data: { categoryId },
  });
};
