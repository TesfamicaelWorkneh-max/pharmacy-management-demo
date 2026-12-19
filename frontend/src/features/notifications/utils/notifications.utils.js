export const formatNotificationTime = (date) => {
  if (!date) return "";

  const notificationDate = new Date(date);

  if (Number.isNaN(notificationDate.getTime())) {
    return "";
  }

  return notificationDate.toLocaleString("en-ET", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Africa/Addis_Ababa",
  });
};

export const getNotificationIcon = (type) => {
  const icons = {
    SALES_ORDER_SUBMITTED: "New sales order",
    SALES_ORDER_RESUBMITTED: "Sales order resubmitted",
    SALES_ORDER_CLAIMED: "Sales order claimed",
    SALES_ORDER_RETURNED: "Sales order needs correction",
    SALE_COMPLETED: "Sale completed",
    SALE_RETURN_REQUESTED: "Return approval requested",
    SALE_RETURN_APPROVED: "Return approved",
    SALE_RETURN_REJECTED: "Return rejected",
    LOW_STOCK: "Low stock alert",
    BATCH_EXPIRING: "Batch expiring",
    BATCH_EXPIRED: "Batch expired",
    SYSTEM: "System notification",
  };

  return icons[type] || "Notification";
};