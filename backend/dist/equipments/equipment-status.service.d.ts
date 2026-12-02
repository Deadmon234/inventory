import type { Prisma } from '@prisma/client';
type OperatingStatus = 'FUNCTIONAL' | 'DEFECTIVE' | 'MAINTENANCE' | 'OUT_OF_SERVICE';
export declare class EquipmentStatusService {
    synchronize(transaction: Prisma.TransactionClient, equipmentId: string, actorId: string, reason: string, fallbackStatus: OperatingStatus): Promise<void>;
}
export {};
