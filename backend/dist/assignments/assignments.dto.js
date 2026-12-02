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
import { IsDateString, IsIn, IsInt, IsOptional, IsUUID, Max, MaxLength, Min, ValidateIf, IsString, } from 'class-validator';
export const ASSIGNMENT_BENEFICIARY_TYPES = [
    'EMPLOYEE',
    'DEPARTMENT',
    'LOCATION',
];
export const ASSIGNMENT_STATUSES = ['ACTIVE', 'RETURNED', 'CANCELLED'];
export class ListAssignmentsDto {
    page = 1;
    pageSize = 20;
    status;
    equipmentId;
    q;
}
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Object)
], ListAssignmentsDto.prototype, "page", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    Max(100),
    __metadata("design:type", Object)
], ListAssignmentsDto.prototype, "pageSize", void 0);
__decorate([
    IsOptional(),
    IsIn(ASSIGNMENT_STATUSES),
    __metadata("design:type", Object)
], ListAssignmentsDto.prototype, "status", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], ListAssignmentsDto.prototype, "equipmentId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], ListAssignmentsDto.prototype, "q", void 0);
export class CreateAssignmentDto {
    equipmentId;
    beneficiaryType;
    employeeId;
    departmentId;
    locationId;
    assignedAt;
    comment;
}
__decorate([
    IsUUID(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "equipmentId", void 0);
__decorate([
    IsIn(ASSIGNMENT_BENEFICIARY_TYPES),
    __metadata("design:type", Object)
], CreateAssignmentDto.prototype, "beneficiaryType", void 0);
__decorate([
    ValidateIf((object) => object.beneficiaryType === 'EMPLOYEE'),
    IsUUID(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "employeeId", void 0);
__decorate([
    ValidateIf((object) => object.beneficiaryType === 'DEPARTMENT'),
    IsUUID(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "departmentId", void 0);
__decorate([
    ValidateIf((object) => object.beneficiaryType === 'LOCATION'),
    IsUUID(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "locationId", void 0);
__decorate([
    IsDateString(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "assignedAt", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "comment", void 0);
export class ReturnAssignmentDto {
    returnedAt;
    comment;
}
__decorate([
    IsDateString(),
    __metadata("design:type", String)
], ReturnAssignmentDto.prototype, "returnedAt", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", String)
], ReturnAssignmentDto.prototype, "comment", void 0);
//# sourceMappingURL=assignments.dto.js.map