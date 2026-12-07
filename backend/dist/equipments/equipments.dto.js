var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateNested, ValidateIf, } from 'class-validator';
export const EQUIPMENT_OPERATING_STATUSES = [
    'FUNCTIONAL',
    'DEFECTIVE',
    'MAINTENANCE',
    'OUT_OF_SERVICE',
];
export const EQUIPMENT_ADMINISTRATIVE_STATUSES = [
    'ACTIVE',
    'RESERVED',
    'ARCHIVED',
];
export const EQUIPMENT_AVAILABILITY_FILTERS = [
    'AVAILABLE',
    'ASSIGNED',
    'MAINTENANCE',
    'OUT_OF_SERVICE',
];
class EquipmentOptionalFieldsDto {
    brand;
    model;
    serialNumber;
    description;
    acquisitionDate;
    owner;
    acquisitionPrice;
    warrantyMonths;
    operatingStatus;
    departmentId;
    locationId;
    comment;
}
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(150),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "brand", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(150),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "model", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(150),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "serialNumber", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "description", void 0);
__decorate([
    IsOptional(),
    IsDateString(),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "acquisitionDate", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(255),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "owner", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(0),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "acquisitionPrice", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(0),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "warrantyMonths", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsIn(EQUIPMENT_OPERATING_STATUSES),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "operatingStatus", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "departmentId", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "locationId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", Object)
], EquipmentOptionalFieldsDto.prototype, "comment", void 0);
export class CreateEquipmentDto extends EquipmentOptionalFieldsDto {
    name;
    categoryId;
}
__decorate([
    Transform(({ value }) => typeof value === 'string' ? value.trim() : value),
    IsString(),
    IsNotEmpty(),
    MaxLength(255),
    __metadata("design:type", String)
], CreateEquipmentDto.prototype, "name", void 0);
__decorate([
    IsUUID(),
    __metadata("design:type", String)
], CreateEquipmentDto.prototype, "categoryId", void 0);
export class UpdateEquipmentDto extends EquipmentOptionalFieldsDto {
    code;
    name;
    categoryId;
}
__decorate([
    Transform(({ value }) => typeof value === 'string' ? value.trim() : value),
    ValidateIf((_object, value) => value !== undefined),
    IsString(),
    IsNotEmpty(),
    MaxLength(50),
    __metadata("design:type", String)
], UpdateEquipmentDto.prototype, "code", void 0);
__decorate([
    Transform(({ value }) => typeof value === 'string' ? value.trim() : value),
    ValidateIf((_object, value) => value !== undefined),
    IsString(),
    IsNotEmpty(),
    MaxLength(255),
    __metadata("design:type", String)
], UpdateEquipmentDto.prototype, "name", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsUUID(),
    __metadata("design:type", String)
], UpdateEquipmentDto.prototype, "categoryId", void 0);
export class EquipmentCharacteristicDto {
    name;
    value;
}
__decorate([
    Transform(({ value }) => typeof value === 'string' ? value.trim() : value),
    IsString(),
    IsNotEmpty(),
    MaxLength(100),
    __metadata("design:type", String)
], EquipmentCharacteristicDto.prototype, "name", void 0);
__decorate([
    Transform(({ value }) => typeof value === 'string' ? value.trim() : value),
    IsString(),
    IsNotEmpty(),
    MaxLength(1000),
    __metadata("design:type", String)
], EquipmentCharacteristicDto.prototype, "value", void 0);
export class UpdateEquipmentCharacteristicsDto {
    characteristics;
}
__decorate([
    IsArray(),
    ArrayMaxSize(30),
    ValidateNested({ each: true }),
    Type(() => EquipmentCharacteristicDto),
    __metadata("design:type", Array)
], UpdateEquipmentCharacteristicsDto.prototype, "characteristics", void 0);
export class ListEquipmentsDto {
    page = 1;
    pageSize = 20;
    q;
    categoryId;
    operatingStatus;
    administrativeStatus;
    locationId;
    availability;
}
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Object)
], ListEquipmentsDto.prototype, "page", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    Max(100),
    __metadata("design:type", Object)
], ListEquipmentsDto.prototype, "pageSize", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], ListEquipmentsDto.prototype, "q", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], ListEquipmentsDto.prototype, "categoryId", void 0);
__decorate([
    IsOptional(),
    IsIn(EQUIPMENT_OPERATING_STATUSES),
    __metadata("design:type", Object)
], ListEquipmentsDto.prototype, "operatingStatus", void 0);
__decorate([
    IsOptional(),
    IsIn(EQUIPMENT_ADMINISTRATIVE_STATUSES),
    __metadata("design:type", Object)
], ListEquipmentsDto.prototype, "administrativeStatus", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], ListEquipmentsDto.prototype, "locationId", void 0);
__decorate([
    IsOptional(),
    IsIn(EQUIPMENT_AVAILABILITY_FILTERS),
    __metadata("design:type", Object)
], ListEquipmentsDto.prototype, "availability", void 0);
//# sourceMappingURL=equipments.dto.js.map