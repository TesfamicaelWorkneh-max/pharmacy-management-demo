
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTION
// --------------------------------------------------

export const runTransaction = async (callback) => {
  return prisma.$transaction(callback, {
    isolationLevel: "Serializable",
    maxWait: 10000,
    timeout: 30000,
  });
};

// --------------------------------------------------
// LOCK EXPENSE
// --------------------------------------------------

export const lockExpense = async (expenseId, db = prisma) => {
  await db.$queryRaw`
    SELECT id
    FROM "Expense"
    WHERE id = ${expenseId}
    FOR UPDATE
  `;
};

// --------------------------------------------------
// EXPENSE CATEGORY
// --------------------------------------------------

export const findExpenseCategoryById = async (
  categoryId,
  db = prisma
) => {
  return db.expenseCategory.findUnique({
    where: {
      id: categoryId,
    },

    select: {
      id: true,
      name: true,
      description: true,
      isActive: true,
    },
  });
};

// --------------------------------------------------
// CREATE EXPENSE
// --------------------------------------------------

export const createExpense = async (data, db = prisma) => {
  return db.expense.create({
    data: {
      expenseNumber: data.expenseNumber,

      title: data.title,
      description: data.description ?? null,

      categoryId: data.categoryId,

      amount: data.amount,

      expenseDate: data.expenseDate,

      paymentMethod: data.paymentMethod,

      referenceNumber: data.referenceNumber ?? null,
      payee: data.payee ?? null,

      receiptUrl: data.receiptUrl ?? null,
      receiptFileId: data.receiptFileId ?? null,

      notes: data.notes ?? null,

      createdById: data.createdById,
    },
  });
};

// --------------------------------------------------
// SHARED EXPENSE INCLUDE
// --------------------------------------------------

const expenseInclude = {
  category: {
    select: {
      id: true,
      name: true,
      description: true,
      isActive: true,
    },
  },

  createdBy: {
    select: {
      id: true,
      username: true,
    },
  },

  postedBy: {
    select: {
      id: true,
      username: true,
    },
  },

  voidedBy: {
    select: {
      id: true,
      username: true,
    },
  },
};

// --------------------------------------------------
// FIND EXPENSE BY ID
// --------------------------------------------------

export const findExpenseById = async (
  expenseId,
  db = prisma
) => {
  return db.expense.findUnique({
    where: {
      id: expenseId,
    },

    include: expenseInclude,
  });
};

// --------------------------------------------------
// FIND ALL EXPENSES WITH PAGINATION
// --------------------------------------------------

export const findAllExpenses = async (
  query,
  db = prisma
) => {
  const {
    page,
    limit,
    search,
    categoryId,
    status,
    paymentMethod,
    startDate,
    endDate,
  } = query;

  // --------------------------------------------------
  // PAGINATION
  // --------------------------------------------------

  const numericPage = Math.max(
    1,
    Math.trunc(Number(page) || 1)
  );

  const numericLimit = Math.min(
    100,
    Math.max(1, Math.trunc(Number(limit) || 20))
  );

  const skip = (numericPage - 1) * numericLimit;

  // --------------------------------------------------
  // BUILD FILTERS
  // --------------------------------------------------

  const where = {
    ...(categoryId && {
      categoryId,
    }),

    ...(status && {
      status,
    }),

    ...(paymentMethod && {
      paymentMethod,
    }),

    ...(startDate || endDate
      ? {
          expenseDate: {
            ...(startDate && {
              gte: new Date(`${startDate}T00:00:00.000Z`),
            }),

            ...(endDate && {
              lte: new Date(`${endDate}T00:00:00.000Z`),
            }),
          },
        }
      : {}),

    ...(search
      ? {
          OR: [
            {
              expenseNumber: {
                contains: search,
                mode: "insensitive",
              },
            },

            {
              title: {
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

            {
              payee: {
                contains: search,
                mode: "insensitive",
              },
            },

            {
              referenceNumber: {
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
          ],
        }
      : {}),
  };

  // --------------------------------------------------
  // FETCH EXPENSES + TOTAL COUNT
  // --------------------------------------------------

  const [expenses, total] = await Promise.all([
    db.expense.findMany({
      where,

      skip,
      take: numericLimit,

      orderBy: [
        {
          expenseDate: "desc",
        },
        {
          createdAt: "desc",
        },
      ],

      include: expenseInclude,
    }),

    db.expense.count({
      where,
    }),
  ]);

  // --------------------------------------------------
  // RETURN RESULTS
  // --------------------------------------------------

  return {
    expenses,

    pagination: {
      page: numericPage,
      limit: numericLimit,
      total,
      totalPages: Math.ceil(total / numericLimit),
    },
  };
};

// --------------------------------------------------
// UPDATE DRAFT EXPENSE
// --------------------------------------------------

export const updateExpense = async (
  expenseId,
  data,
  db = prisma
) => {
  return db.expense.update({
    where: {
      id: expenseId,
    },

    data: {
      title: data.title,
      description: data.description ?? null,

      categoryId: data.categoryId,

      amount: data.amount,

      expenseDate: data.expenseDate,

      paymentMethod: data.paymentMethod,

      referenceNumber: data.referenceNumber ?? null,
      payee: data.payee ?? null,

      receiptUrl: data.receiptUrl ?? null,
      receiptFileId: data.receiptFileId ?? null,

      notes: data.notes ?? null,
    },
  });
};

// --------------------------------------------------
// POST EXPENSE
// --------------------------------------------------

export const markExpensePosted = async (
  expenseId,
  postedById,
  postedAt,
  db = prisma
) => {
  return db.expense.update({
    where: {
      id: expenseId,
    },

    data: {
      status: "POSTED",
      postedById,
      postedAt,
    },
  });
};

// --------------------------------------------------
// VOID EXPENSE
// --------------------------------------------------

export const markExpenseVoided = async (
  expenseId,
  voidedById,
  voidedAt,
  voidReason,
  db = prisma
) => {
  return db.expense.update({
    where: {
      id: expenseId,
    },

    data: {
      status: "VOIDED",
      voidedById,
      voidedAt,
      voidReason,
    },
  });
};
