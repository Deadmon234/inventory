var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength, ValidateIf, } from 'class-validator';
const trim = ({ value }) => typeof value === 'string' ? value.trim() : value;
export class CreateCategoryDto {
    code;
    name;
    description;
}
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(50),
    __metadata("design:type", String)
], CreateCategoryDto.prototype, "code", void 0);
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(150),
    __metadata("design:type", String)
], CreateCategoryDto.prototype, "name", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", String)
], CreateCategoryDto.prototype, "description", void 0);
export class CreateDepartmentDto {
    code;
    name;
    description;
}
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(50),
    __metadata("design:type", String)
], CreateDepartmentDto.prototype, "code", void 0);
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(150),
    __metadata("design:type", String)
], CreateDepartmentDto.prototype, "name", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", String)
], CreateDepartmentDto.prototype, "description", void 0);
export class CreateLocationDto {
    code;
    name;
    description;
    parentId;
}
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(50),
    __metadata("design:type", String)
], CreateLocationDto.prototype, "code", void 0);
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(150),
    __metadata("design:type", String)
], CreateLocationDto.prototype, "name", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", String)
], CreateLocationDto.prototype, "description", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], CreateLocationDto.prototype, "parentId", void 0);
export class CreateEmployeeDto {
    type;
    matricule;
    firstname;
    lastname;
    email;
    phone;
    departmentId;
    position;
}
__decorate([
    ValidateIf((_, value) => value !== undefined),
    IsIn(['EMPLOYEE', 'STAGIAIRE']),
    __metadata("design:type", String)
], CreateEmployeeDto.prototype, "type", void 0);
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(50),
    __metadata("design:type", String)
], CreateEmployeeDto.prototype, "matricule", void 0);
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(100),
    __metadata("design:type", String)
], CreateEmployeeDto.prototype, "firstname", void 0);
__decorate([
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(100),
    __metadata("design:type", String)
], CreateEmployeeDto.prototype, "lastname", void 0);
__decorate([
    Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value),
    IsEmail(),
    MaxLength(255),
    __metadata("design:type", String)
], CreateEmployeeDto.prototype, "email", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(50),
    __metadata("design:type", String)
], CreateEmployeeDto.prototype, "phone", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], CreateEmployeeDto.prototype, "departmentId", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(150),
    __metadata("design:type", String)
], CreateEmployeeDto.prototype, "position", void 0);
export class UpdateCategoryDto {
    code;
    name;
    description;
}
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(50),
    __metadata("design:type", String)
], UpdateCategoryDto.prototype, "code", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(150),
    __metadata("design:type", String)
], UpdateCategoryDto.prototype, "name", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(5000),
    __metadata("design:type", Object)
], UpdateCategoryDto.prototype, "description", void 0);
export class UpdateDepartmentDto extends UpdateCategoryDto {
}
export class UpdateLocationDto extends UpdateCategoryDto {
    parentId;
}
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", Object)
], UpdateLocationDto.prototype, "parentId", void 0);
export class UpdateEmployeeDto {
    type;
    matricule;
    firstname;
    lastname;
    email;
    phone;
    departmentId;
    position;
}
__decorate([
    ValidateIf((_, value) => value !== undefined),
    IsIn(['EMPLOYEE', 'STAGIAIRE']),
    __metadata("design:type", String)
], UpdateEmployeeDto.prototype, "type", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(50),
    __metadata("design:type", String)
], UpdateEmployeeDto.prototype, "matricule", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(100),
    __metadata("design:type", String)
], UpdateEmployeeDto.prototype, "firstname", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MinLength(1),
    MaxLength(100),
    __metadata("design:type", String)
], UpdateEmployeeDto.prototype, "lastname", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value),
    IsEmail(),
    MaxLength(255),
    __metadata("design:type", Object)
], UpdateEmployeeDto.prototype, "email", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(50),
    __metadata("design:type", Object)
], UpdateEmployeeDto.prototype, "phone", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", Object)
], UpdateEmployeeDto.prototype, "departmentId", void 0);
__decorate([
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(150),
    __metadata("design:type", Object)
], UpdateEmployeeDto.prototype, "position", void 0);
export class SetReferenceActiveDto {
    active;
}
__decorate([
    IsBoolean(),
    __metadata("design:type", Boolean)
], SetReferenceActiveDto.prototype, "active", void 0);
//# sourceMappingURL=references.dto.js.map