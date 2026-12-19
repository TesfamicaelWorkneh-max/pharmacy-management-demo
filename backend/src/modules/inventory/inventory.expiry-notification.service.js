
import { prisma } from "../../config/database.js";
import * as inventoryRepository from "./inventory.repository.js";

const BUSINESS_TIME_ZONE = "Africa/Addis_Ababa";
const EXPIRING_SOON_MONTHS = 3;

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

const getBusinessDate = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const getDateKey = (date) => {
  if (!date) return null;

  return date instanceof Date
    ? date.toISOString().slice(0, 10)
    : date.toString().slice(0, 10);
};

// Add calendar months instead of a fixed number of days.
// Handles month-end dates safely, such as May 31 + 3 months.
const addMonthsToDateKey = (dateKey, months) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  const targetMonth = new Date(
    Date.UTC(year, month - 1 + months, 1),
  );

  const lastDayOfTargetMonth = new Date(
    Date.UTC(
      targetMonth.getUTCFullYear(),
      targetMonth.getUTCMonth() + 1,
      0,
    ),
  ).getUTCDate();

  const targetDay = Math.min(day, lastDayOfTargetMonth);

  return new Date(
    Date.UTC(
      targetMonth.getUTCFullYear(),
      targetMonth.getUTCMonth(),
      targetDay,
    ),
  )
    .toISOString()
    .slice(0, 10);
};

const getDaysUntilExpiry = (expiryDate, today) => {
  return Math.floor(
    (
      Date.parse(`${expiryDate}T00:00:00Z`) -
      Date.parse(`${today}T00:00:00Z`)
    ) / 86400000,
  );
};

// --------------------------------------------------
// BUILD EXPIRY NOTIFICATIONS
// --------------------------------------------------

const buildExpiryNotification = (batch, today) => {
  const expiryDate = getDateKey(batch.expiryDate);

  const expired =
    batch.status === "EXPIRED" || expiryDate < today;

  if (expired) {
    return {
      type: "BATCH_EXPIRED",
      title: "Stock batch expired",
      message:
        `${batch.product.name} (${batch.product.sku}) ` +
        `batch ${batch.batchNumber} expired on ${expiryDate}. ` +
        `Remaining quantity: ${batch.remainingQuantity}.`,
    };
  }

  const expiringSoonDate = addMonthsToDateKey(
    today,
    EXPIRING_SOON_MONTHS,
  );

  if (
    batch.status !== "ACTIVE" ||
    expiryDate < today ||
    expiryDate > expiringSoonDate
  ) {
    return null;
  }

  const daysUntilExpiry = getDaysUntilExpiry(expiryDate, today);

  const expiryMessage =
    daysUntilExpiry === 0
      ? "expires today"
      : `expires in ${daysUntilExpiry} day${daysUntilExpiry === 1 ? "" : "s"}`;

  return {
    type: "BATCH_EXPIRING",
    title: "Stock batch expiring soon",
    message:
      `${batch.product.name} (${batch.product.sku}) ` +
      `batch ${batch.batchNumber} ${expiryMessage} ` +
      `on ${expiryDate}. Remaining quantity: ${batch.remainingQuantity}.`,
  };
};

// --------------------------------------------------
// MAIN EXPIRY NOTIFICATION CHECK
// --------------------------------------------------

export const runExpiryNotificationCheck = async () => {
  const today = getBusinessDate();

  const [batches, managers] = await Promise.all([
    inventoryRepository.findExpiryNotificationBatches(),
    inventoryRepository.findActiveManagers(),
  ]);

  if (!managers.length || !batches.length) {
    return {
      checkedBatches: batches.length,
      managers: managers.length,
      createdNotifications: 0,
    };
  }

  const candidates = batches
    .map((batch) => {
      const notification = buildExpiryNotification(batch, today);

      if (!notification) return null;

      return {
        batchId: batch.id,
        ...notification,
      };
    })
    .filter(Boolean);

  if (!candidates.length) {
    return {
      checkedBatches: batches.length,
      managers: managers.length,
      createdNotifications: 0,
    };
  }

  const managerIds = managers.map((manager) => manager.id);
  const batchIds = [...new Set(candidates.map((item) => item.batchId))];

  // Find notifications already sent for these batches.
  const existingNotifications = await prisma.notification.findMany({
    where: {
      recipientId: {
        in: managerIds,
      },
      referenceId: {
        in: batchIds,
      },
      type: {
        in: ["BATCH_EXPIRING", "BATCH_EXPIRED"],
      },
    },
    select: {
      recipientId: true,
      referenceId: true,
      type: true,
    },
  });

  const existingKeys = new Set(
    existingNotifications.map(
      (notification) =>
        `${notification.recipientId}:${notification.referenceId}:${notification.type}`,
    ),
  );

  const notificationsToCreate = [];

  for (const manager of managers) {
    for (const candidate of candidates) {
      const key =
        `${manager.id}:${candidate.batchId}:${candidate.type}`;

      if (existingKeys.has(key)) continue;

      notificationsToCreate.push({
        recipientId: manager.id,
        type: candidate.type,
        title: candidate.title,
        message: candidate.message,
        referenceId: candidate.batchId,
      });
    }
  }

  if (!notificationsToCreate.length) {
    return {
      checkedBatches: batches.length,
      managers: managers.length,
      createdNotifications: 0,
    };
  }

  const result = await prisma.notification.createMany({
    data: notificationsToCreate,
  });

  return {
    checkedBatches: batches.length,
    managers: managers.length,
    createdNotifications: result.count,
  };
};
