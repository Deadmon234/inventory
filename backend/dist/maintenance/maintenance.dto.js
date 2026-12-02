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
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, } from 'class-validator';
export const MAINTENANCE_STATUSES = [
    'PLANNED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
];
export class ListMaintenanceDto {
    page = 1;
    pageSize = 20;
    status;
    equipmentId;
    incidentId;
    technicianId;
    q;
}
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Object)
], ListMaintenanceDto.prototype, "page", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    Max(100),
    __metadata("design:type", Object)
], ListMaintenanceDto.prototype, "pageSize", void 0);
__decorate([
    IsOptional(),
    IsIn(MAINTENANCE_STATUSES),
    __metadata("design:type", Object)
], ListMaintenanceDto.prototype, "status", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], ListMaintenanceDto.prototype, "equipmentId", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], ListMaintenanceDto.prototype, "incidentId", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], ListMaintenanceDto.prototype, "technicianId", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], ListMaintenanceDto.prototype, "q", void 0);
export class CreateMaintenanceDto {
    equipmentId;
    incidentId;
    technicianId;
    plannedAt;
    interventionType;
    diagnosis;
    actions;
    replacedParts;
    repairCost;
    result;
    comment;
}
__decorate([
    IsUUID(),
    __metadata("design:type", String)
], CreateMaintenanceDto.prototype, "equipmentId", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], CreateMaintenanceDto.prototype, "incidentId", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], CreateMaintenanceDto.prototype, "technicianId", void 0);
__decorate([
    IsDateString(),
    __metadata("design:type", String)
], CreateMaintenanceDto.prototype, "plannedAt", void 0);
__decorate([
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    IsNotEmpty(),
    MaxLength(150),
    __metadata("design:type", String)
], CreateMaintenanceDto.prototype, "interventionType", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    __metadata("design:type", Object)
], CreateMaintenanceDto.prototype, "diagnosis", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    __metadata("design:type", Object)
], CreateMaintenanceDto.prototype, "actions", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    __metadata("design:type", Object)
], CreateMaintenanceDto.prototype, "replacedParts", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => value === undefined || value === null || value === '' ? value : Number(value)),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(0),
    __metadata("design:type", Object)
], CreateMaintenanceDto.prototype, "repairCost", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    MaxLength(30),
    __metadata("design:type", Object)
], CreateMaintenanceDto.prototype, "result", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    __metadata("design:type", Object)
], CreateMaintenanceDto.prototype, "comment", void 0);
export class UpdateMaintenanceDto {
    status;
    plannedAt;
    interventionType;
    diagnosis;
    actions;
    replacedParts;
    repairCost;
    result;
    comment;
}
__decorate([
    IsOptional(),
    IsIn(MAINTENANCE_STATUSES),
    __metadata("design:type", Object)
], UpdateMaintenanceDto.prototype, "status", void 0);
__decorate([
    IsOptional(),
    IsDateString(),
    __metadata("design:type", String)
], UpdateMaintenanceDto.prototype, "plannedAt", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    IsNotEmpty(),
    MaxLength(150),
    __metadata("design:type", String)
], UpdateMaintenanceDto.prototype, "interventionType", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    __metadata("design:type", Object)
], UpdateMaintenanceDto.prototype, "diagnosis", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    __metadata("design:type", Object)
], UpdateMaintenanceDto.prototype, "actions", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    __metadata("design:type", Object)
], UpdateMaintenanceDto.prototype, "replacedParts", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => value === undefined || value === null || value === '' ? value : Number(value)),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(0),
    __metadata("design:type", Object)
], UpdateMaintenanceDto.prototype, "repairCost", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    MaxLength(30),
    __metadata("design:type", Object)
], UpdateMaintenanceDto.prototype, "result", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    __metadata("design:type", Object)
], UpdateMaintenanceDto.prototype, "comment", void 0);
export class AssignMaintenanceTechnicianDto {
    technicianId;
}
__decorate([
    IsUUID(),
    __metadata("design:type", String)
], AssignMaintenanceTechnicianDto.prototype, "technicianId", void 0);
//# sourceMappingURL=maintenance.dto.js.map