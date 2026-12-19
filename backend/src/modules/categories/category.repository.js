
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// SHARED CATEGORY INCLUDE
// --------------------------------------------------

const categoryInclude = {
  _count: {
    select: {
      products: true,
      subcategories: true,
    },
  },
};

// --------------------------------------------------
// CREATE CATEGORY
// --------------------------------------------------

export const create = async (data, db = prisma) => {
  return db.category.create({
    data,
    include: categoryInclude,
  });
};

// --------------------------------------------------
// GET ALL CATEGORIES (LOOKUP)
// --------------------------------------------------

export const findAll = async (db = prisma) => {
  return db.category.findMany({
    orderBy: {
      name: "asc",
    },
    include: categoryInclude,
  });
};

// --------------------------------------------------
// GET PAGINATED CATEGORIES
// --------------------------------------------------

export const findAllPaginated = async (
  { page, limit, search, status },
  db = prisma
) => {
  const where = {};

  if (search) {
    where.OR = [
      {
        name: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: search,
          mode: "insensitive",
        },
      },
    ];
  }

  if (status === "ACTIVE") {
    where.isActive = true;
  } else if (status === "INACTIVE") {
    where.isActive = false;
  }

  const skip = (page - 1) * limit;

  const [categories, totalRecords] = await Promise.all([
    db.category.findMany({
      where,
      skip,
      take: limit,
      orderBy: [
        {
          name: "asc",
        },
        {
          id: "asc",
        },
      ],
      include: categoryInclude,
    }),

    db.category.count({
      where,
    }),
  ]);

  const totalPages = Math.ceil(totalRecords / limit);

  return {
    categories,
    pagination: {
      page,
      limit,
      totalRecords,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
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
    include: categoryInclude,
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
