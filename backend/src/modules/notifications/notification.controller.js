import * as notificationService from "./notification.service.js";

// --------------------------------------------------
// GET MY NOTIFICATIONS
// --------------------------------------------------

export const getMyNotifications = async (req, res) => {
  const result = await notificationService.getMyNotifications(
    req.user.id,
    {
      page: req.query.page,
      limit: req.query.limit,
    }
  );

  res.status(200).json({
    status: "success",
    results: result.notifications.length,
    data: result,
  });
};

// --------------------------------------------------
// MARK ONE AS READ
// --------------------------------------------------

export const markNotificationAsRead = async (req, res) => {
  const notification =
    await notificationService.markNotificationAsRead(
      req.params.notificationId,
      req.user.id
    );

  res.status(200).json({
    status: "success",
    message: "Notification marked as read.",
    data: {
      notification,
    },
  });
};

// --------------------------------------------------
// MARK ALL AS READ
// --------------------------------------------------

export const markAllNotificationsAsRead = async (req, res) => {
  const result =
    await notificationService.markAllNotificationsAsRead(
      req.user.id
    );

  res.status(200).json({
    status: "success",
    message: "All notifications marked as read.",
    data: result,
  });
};
export const deleteMyNotification = async (req, res) => {
  await notificationService.deleteMyNotification(
    req.params.notificationId,
    req.user.id
  );

  res.status(200).json({
    status: "success",
    message: "Notification removed.",
  });
};

export const clearMyReadNotifications = async (req, res) => {
  const result = await notificationService.clearMyReadNotifications(
    req.user.id
  );

  res.status(200).json({
    status: "success",
    message: "Read notifications cleared.",
    data: result,
  });
};