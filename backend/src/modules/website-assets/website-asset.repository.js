import { prisma } from "../../config/database.js";

export const findByKey = (key) => {
  return prisma.websiteAsset.findUnique({
    where: { key },
  });
};

export const findAll = () => {
  return prisma.websiteAsset.findMany({
    orderBy: { key: "asc" },
  });
};

export const create = (data) => {
  return prisma.websiteAsset.create({
    data,
  });
};

export const update = (id, data) => {
  return prisma.websiteAsset.update({
    where: { id },
    data,
  });
};

export const deleteById = (id) => {
  return prisma.websiteAsset.delete({
    where: { id },
  });
};