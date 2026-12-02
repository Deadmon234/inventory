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
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards, } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { AssignMaintenanceTechnicianDto, CreateMaintenanceDto, ListMaintenanceDto, UpdateMaintenanceDto, } from './maintenance.dto.js';
import { MaintenanceService } from './maintenance.service.js';
let MaintenanceController = class MaintenanceController {
    maintenanceService;
    constructor(maintenanceService) {
        this.maintenanceService = maintenanceService;
    }
    list(query, user) {
        return this.maintenanceService.list(query, user);
    }
    getFilters(user) {
        return this.maintenanceService.getFilters(user);
    }
    getSummary(user) {
        return this.maintenanceService.getSummary(user);
    }
    getById(id, user) {
        return this.maintenanceService.getById(id, user);
    }
    create(body, user) {
        return this.maintenanceService.create(body, user);
    }
    update(id, body, user) {
        return this.maintenanceService.update(id, body, user);
    }
    assignTechnician(id, body, user) {
        return this.maintenanceService.assignTechnician(id, body, user);
    }
};
__decorate([
    Get(),
    __param(0, Query()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ListMaintenanceDto, Object]),
    __metadata("design:returntype", void 0)
], MaintenanceController.prototype, "list", null);
__decorate([
    Get('filters'),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], MaintenanceController.prototype, "getFilters", null);
__decorate([
    Get('summary'),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], MaintenanceController.prototype, "getSummary", null);
__decorate([
    Get(':id'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], MaintenanceController.prototype, "getById", null);
__decorate([
    Post(),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateMaintenanceDto, Object]),
    __metadata("design:returntype", void 0)
], MaintenanceController.prototype, "create", null);
__decorate([
    Patch(':id'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateMaintenanceDto, Object]),
    __metadata("design:returntype", void 0)
], MaintenanceController.prototype, "update", null);
__decorate([
    Patch(':id/technician'),
    Roles('ADMIN'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, AssignMaintenanceTechnicianDto, Object]),
    __metadata("design:returntype", void 0)
], MaintenanceController.prototype, "assignTechnician", null);
MaintenanceController = __decorate([
    Controller('api/maintenance'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('ADMIN', 'TECHNICIEN'),
    __metadata("design:paramtypes", [MaintenanceService])
], MaintenanceController);
export { MaintenanceController };
//# sourceMappingURL=maintenance.controller.js.map