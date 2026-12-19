import { apiRequest } from "@/services/api";

export const getMyNotifications = (page = 1, limit = 20) => {
  return apiRequest(`/api/notifications?page=${page}&limit=${limit}`);
};

export const markNotificationAsRead = (notificationId) => {
  return apiRequest(`/api/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
};

export const markAllNotificationsAsRead = () => {
  return apiRequest("/api/notifications/read-all", {
    method: "PATCH",
  });
};

export const deleteMyNotification = (notificationId) => {
  return apiRequest(`/api/notifications/${notificationId}`, {
    method: "DELETE",
  });
};

export const clearMyReadNotifications = () => {
  return apiRequest("/api/notifications/read", {
    method: "DELETE",
  });
};