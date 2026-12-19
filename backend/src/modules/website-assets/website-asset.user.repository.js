import { prisma } from "../../config/database.js";

export const findUserById = (id) => {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      role: true,
      profileImageUrl: true,
      profileImageFileId: true,
    },
  });
};

export const updateProfileImage = (id, data) => {
  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      username: true,
      role: true,
      profileImageUrl: true,
      profileImageFileId: true,
    },
  });
};