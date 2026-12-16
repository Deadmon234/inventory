export declare const NOTIFICATION_VIEWS: readonly ["active", "archived", "favorites"];
export declare class NotificationListQueryDto {
    view?: (typeof NOTIFICATION_VIEWS)[number];
    cursor?: string;
}
export declare const NOTIFICATION_ACTIONS: readonly ["archive", "restore", "delete", "favorite", "unfavorite"];
export declare class NotificationBulkActionDto {
    action: (typeof NOTIFICATION_ACTIONS)[number];
    ids: string[];
}
