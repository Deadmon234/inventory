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
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min, } from 'class-validator';
export const INCIDENT_STATUSES = [
    'NEW',
    'DIAGNOSIS',
    'WAITING_PARTS',
    'RESOLVED',
    'CLOSED',
];
export const INCIDENT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
export class ListIncidentsDto {
    page = 1;
    pageSize = 20;
    status;
    priority;
    equipmentId;
    q;
}
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Object)
], ListIncidentsDto.prototype, "page", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    Max(100),
    __metadata("design:type", Object)
], ListIncidentsDto.prototype, "pageSize", void 0);
__decorate([
    IsOptional(),
    IsIn(INCIDENT_STATUSES),
    __metadata("design:type", Object)
], ListIncidentsDto.prototype, "status", void 0);
__decorate([
    IsOptional(),
    IsIn(INCIDENT_PRIORITIES),
    __metadata("design:type", Object)
], ListIncidentsDto.prototype, "priority", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], ListIncidentsDto.prototype, "equipmentId", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], ListIncidentsDto.prototype, "q", void 0);
export class CreateIncidentDto {
    equipmentId;
    problemType;
    description;
    priority;
}
__decorate([
    IsUUID(),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "equipmentId", void 0);
__decorate([
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    IsNotEmpty(),
    MaxLength(150),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "problemType", void 0);
__decorate([
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    IsNotEmpty(),
    MaxLength(5000),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "description", void 0);
__decorate([
    IsOptional(),
    IsIn(INCIDENT_PRIORITIES),
    __metadata("design:type", Object)
], CreateIncidentDto.prototype, "priority", void 0);
export class UpdateIncidentStatusDto {
    status;
    comment;
}
__decorate([
    IsIn(INCIDENT_STATUSES),
    __metadata("design:type", Object)
], UpdateIncidentStatusDto.prototype, "status", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", String)
], UpdateIncidentStatusDto.prototype, "comment", void 0);
export class AssignIncidentTechnicianDto {
    technicianId;
}
__decorate([
    IsUUID(),
    __metadata("design:type", String)
], AssignIncidentTechnicianDto.prototype, "technicianId", void 0);
//# sourceMappingURL=incidents.dto.js.map