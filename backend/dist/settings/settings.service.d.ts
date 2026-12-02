import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateSettingsDto } from './settings.dto.js';
export declare class SettingsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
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
    update(dto: UpdateSettingsDto): import("@prisma/client").Prisma.Prisma__AppSettingClient<{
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
