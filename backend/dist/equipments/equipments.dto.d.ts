export declare const EQUIPMENT_OPERATING_STATUSES: readonly ["FUNCTIONAL", "DEFECTIVE", "MAINTENANCE", "OUT_OF_SERVICE"];
export declare const EQUIPMENT_ADMINISTRATIVE_STATUSES: readonly ["ACTIVE", "RESERVED", "ARCHIVED"];
export declare const EQUIPMENT_AVAILABILITY_FILTERS: readonly ["AVAILABLE", "ASSIGNED", "MAINTENANCE", "OUT_OF_SERVICE"];
declare class EquipmentOptionalFieldsDto {
    brand?: string | null;
    model?: string | null;
    serialNumber?: string | null;
    description?: string | null;
    acquisitionDate?: string | null;
    owner?: string | null;
    acquisitionPrice?: number | null;
    warrantyMonths?: number | null;
    operatingStatus?: (typeof EQUIPMENT_OPERATING_STATUSES)[number];
    departmentId?: string | null;
    locationId?: string | null;
    comment?: string | null;
}
export declare class CreateEquipmentDto extends EquipmentOptionalFieldsDto {
    name: string;
    categoryId: string;
}
export declare class UpdateEquipmentDto extends EquipmentOptionalFieldsDto {
    code?: string;
    name?: string;
    categoryId?: string;
}
export declare class EquipmentCharacteristicDto {
    name: string;
    value: string;
}
export declare class UpdateEquipmentCharacteristicsDto {
    characteristics: EquipmentCharacteristicDto[];
}
export declare class ListEquipmentsDto {
    page: number;
    pageSize: number;
    q?: string;
    categoryId?: string;
    operatingStatus?: (typeof EQUIPMENT_OPERATING_STATUSES)[number];
    administrativeStatus?: (typeof EQUIPMENT_ADMINISTRATIVE_STATUSES)[number];
    locationId?: string;
    availability?: (typeof EQUIPMENT_AVAILABILITY_FILTERS)[number];
}
export {};
