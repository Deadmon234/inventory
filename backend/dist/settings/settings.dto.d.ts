export declare class UpdateSettingsDto {
    organizationName?: string;
    supportEmail?: string;
    currency?: 'XOF' | 'EUR';
    timeZone?: 'Africa/Abidjan' | 'Africa/Lagos';
    notificationsEnabled?: boolean;
    maintenanceAlerts?: boolean;
}
