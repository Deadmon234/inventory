var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards, } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CreateCategoryDto, CreateDepartmentDto, CreateEmployeeDto, CreateLocationDto, SetReferenceActiveDto, UpdateCategoryDto, UpdateDepartmentDto, UpdateEmployeeDto, UpdateLocationDto, } from './references.dto.js';
import { ReferencesService } from './references.service.js';
let ReferencesController = class ReferencesController {
    referencesService;
    constructor(referencesService) {
        this.referencesService = referencesService;
    }
    list() {
        return this.referencesService.list();
    }
    createCategory(body) {
        return this.referencesService.createCategory(body);
    }
    createDepartment(body) {
        return this.referencesService.createDepartment(body);
    }
    createLocation(body) {
        return this.referencesService.createLocation(body);
    }
    createEmployee(body) {
        return this.referencesService.createEmployee(body);
    }
    updateCategory(id, body) {
        return this.referencesService.updateCategory(id, body);
    }
    updateDepartment(id, body) {
        return this.referencesService.updateDepartment(id, body);
    }
    updateLocation(id, body) {
        return this.referencesService.updateLocation(id, body);
    }
    updateEmployee(id, body) {
        return this.referencesService.updateEmployee(id, body);
    }
    setCategoryActive(id, body) {
        return this.referencesService.setCategoryActive(id, body.active);
    }
    setDepartmentActive(id, body) {
        return this.referencesService.setDepartmentActive(id, body.active);
    }
    setLocationActive(id, body) {
        return this.referencesService.setLocationActive(id, body.active);
    }
    setEmployeeActive(id, body) {
        return this.referencesService.setEmployeeActive(id, body.active);
    }
};
__decorate([
    Get(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "list", null);
__decorate([
    Post('categories'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateCategoryDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "createCategory", null);
__decorate([
    Post('departments'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateDepartmentDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "createDepartment", null);
__decorate([
    Post('locations'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateLocationDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "createLocation", null);
__decorate([
    Post('employees'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateEmployeeDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "createEmployee", null);
__decorate([
    Patch('categories/:id'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateCategoryDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "updateCategory", null);
__decorate([
    Patch('departments/:id'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateDepartmentDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "updateDepartment", null);
__decorate([
    Patch('locations/:id'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateLocationDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "updateLocation", null);
__decorate([
    Patch('employees/:id'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateEmployeeDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "updateEmployee", null);
__decorate([
    Patch('categories/:id/active'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SetReferenceActiveDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "setCategoryActive", null);
__decorate([
    Patch('departments/:id/active'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SetReferenceActiveDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "setDepartmentActive", null);
__decorate([
    Patch('locations/:id/active'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SetReferenceActiveDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "setLocationActive", null);
__decorate([
    Patch('employees/:id/active'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SetReferenceActiveDto]),
    __metadata("design:returntype", void 0)
], ReferencesController.prototype, "setEmployeeActive", null);
ReferencesController = __decorate([
    Controller('api/references'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('ADMIN'),
    __metadata("design:paramtypes", [ReferencesService])
], ReferencesController);
export { ReferencesController };
//# sourceMappingURL=references.controller.js.map