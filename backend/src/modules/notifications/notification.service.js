import { prisma } from "../../config/database.js";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// GET MY NOTIFICATIONS
// --------------------------------------------------

export const getMyNotifications = async (userId, options = {}) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(options.limit) || 20));

  const skip = (page - 1) * limit;

  const where = {
    recipientId: userId,
  };

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.notification.count({
      where,
    }),

    prisma.notification.count({
      where: {
        recipientId: userId,
        isRead: false,
      },
    }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// --------------------------------------------------
// MARK ONE NOTIFICATION AS READ
// --------------------------------------------------

export const markNotificationAsRead = async (
  notificationId,
  userId
) => {
  const notification = await prisma.notification.findFirst({
    where: {
      id: notificationId,
      recipientId: userId,
    },
  });

  if (!notification) {
    throw new AppError("Notification not found.", 404);
  }

  if (!notification.isRead) {
    await prisma.notification.update({
      where: {
        id: notification.id,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  return {
    ...notification,
    isRead: true,
    readAt: notification.readAt || new Date(),
  };
};

// --------------------------------------------------
// MARK ALL NOTIFICATIONS AS READ
// --------------------------------------------------

export const markAllNotificationsAsRead = async (userId) => {
  const result = await prisma.notification.updateMany({
    where: {
      recipientId: userId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  return {
    updatedCount: result.count,
  };
};
export const deleteMyNotification = async (notificationId, userId) => {
  const notification = await prisma.notification.findFirst({
    where: {
      id: notificationId,
      recipientId: userId,
    },
    select: { id: true },
  });

  if (!notification) {
    throw new AppError("Notification not found.", 404);
  }

  await prisma.notification.deleteMany({
    where: {
      id: notificationId,
      recipientId: userId,
    },
  });

  return { deleted: true };
};

export const clearMyReadNotifications = async (userId) => {
  const result = await prisma.notification.deleteMany({
    where: {
      recipientId: userId,
      isRead: true,
    },
  });

  return {
    deletedCount: result.count,
  };
};