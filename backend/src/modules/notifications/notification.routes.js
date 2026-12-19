import { Router } from "express";
import * as notificationController from "./notification.controller.js";
import authenticate from "../../middlewares/authenticate.middleware.js";

const router = Router();

router.use(authenticate);

router.get("/", notificationController.getMyNotifications);

router.patch(
  "/read-all",
  notificationController.markAllNotificationsAsRead
);

// Keep this route before /:notificationId.
router.delete(
  "/read",
  notificationController.clearMyReadNotifications
);

router.patch(
  "/:notificationId/read",
  notificationController.markNotificationAsRead
);

router.delete(
  "/:notificationId",
  notificationController.deleteMyNotification
);

export default router;