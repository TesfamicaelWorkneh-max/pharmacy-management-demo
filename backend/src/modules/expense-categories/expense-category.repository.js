import {prisma }from "../../config/database.js";

export const expenseCategoryRepository = {
  create(data) {
    return prisma.expenseCategory.create({
      data,
    });
  },

  findById(id) {
    return prisma.expenseCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            expenses: true,
          },
        },
      },
    });
  },

  findByName(name) {
    return prisma.expenseCategory.findUnique({
      where: {
        name,
      },
    });
  },

  findAll({ search, isActive }) {
    return prisma.expenseCategory.findMany({
      where: {
        ...(search && {
          name: {
            contains: search,
            mode: "insensitive",
          },
        }),

        ...(isActive !== undefined && {
          isActive,
        }),
      },

      orderBy: [
        { isActive: "desc" },
        { name: "asc" },
      ],

      include: {
        _count: {
          select: {
            expenses: true,
          },
        },
      },
    });
  },

  update(id, data) {
    return prisma.expenseCategory.update({
      where: { id },
      data,
    });
  },

  setActiveStatus(id, isActive) {
    return prisma.expenseCategory.update({
      where: { id },
      data: { isActive },
    });
  },
};