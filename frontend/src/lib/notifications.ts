export type AppNotification = {
  id: string;
  title: string;
  message: string;
  entityType: string;
  entityId: string;
  readAt: string | null;
  archivedAt: string | null;
  isFavorite: boolean;
  createdAt: string;
};

export type NotificationList = {
  items: AppNotification[];
  unreadCount: number;
  nextCursor: string | null;
};

export type NotificationView = "active" | "archived" | "favorites";

export type NotificationAction =
  | "archive"
  | "restore"
  | "delete"
  | "favorite"
  | "unfavorite";

export function notificationHref(item: AppNotification): string {
  if (item.entityType === "INCIDENT") return "/incidents";
  if (item.entityType === "MAINTENANCE") return "/maintenance";
  return "/notifications";
}

export function formatNotificationDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
