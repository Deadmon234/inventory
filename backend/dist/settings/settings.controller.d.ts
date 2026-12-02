import { UpdateSettingsDto } from './settings.dto.js';
import { SettingsService } from './settings.service.js';
export declare class SettingsController {
    private readonly settingsService;
    constructor(settingsService: SettingsService);
    get(): import("@prisma/client").Prisma.Prisma__AppSettingClient<{
        id: number;
        updatedAt: Date;
        organizationName: string;
        supportEmail: string;
        currency: string;
        timeZone: string;
        notificationsEnabled: boolean;
        maintenanceAlerts: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    update(body: UpdateSettingsDto): import("@prisma/client").Prisma.Prisma__AppSettingClient<{
        id: number;
        updatedAt: Date;
        organizationName: string;
        supportEmail: string;
        currency: string;
        timeZone: string;
        notificationsEnabled: boolean;
        maintenanceAlerts: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
}
