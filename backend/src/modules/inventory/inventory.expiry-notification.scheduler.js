
import {
  runExpiryNotificationCheck,
} from "./inventory.expiry-notification.service.js";

const CHECK_INTERVAL = 24 * 60 * 60 * 1000;

let schedulerInterval = null;
let isRunning = false;

const executeExpiryCheck = async () => {
  if (isRunning) return;

  isRunning = true;

  try {
    const result = await runExpiryNotificationCheck();

    console.log("[Expiry Notifications]", {
      checkedBatches: result.checkedBatches,
      managers: result.managers,
      createdNotifications: result.createdNotifications,
    });
  } catch (error) {
    console.error(
      "[Expiry Notifications] Check failed:",
      error,
    );
  } finally {
    isRunning = false;
  }
};

export const startExpiryNotificationScheduler = () => {
  if (schedulerInterval) return;

  console.log("[Expiry Notifications] Scheduler started.");

  // Run once immediately.
  void executeExpiryCheck();

  // Repeat every 24 hours.
  schedulerInterval = setInterval(
    executeExpiryCheck,
    CHECK_INTERVAL,
  );
};

export const stopExpiryNotificationScheduler = () => {
  if (!schedulerInterval) return;

  clearInterval(schedulerInterval);
  schedulerInterval = null;

  console.log("[Expiry Notifications] Scheduler stopped.");
};
