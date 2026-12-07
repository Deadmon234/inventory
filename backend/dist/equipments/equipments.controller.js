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
import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards, } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { EquipmentsService } from './equipments.service.js';
import { CreateEquipmentDto, UpdateEquipmentCharacteristicsDto, ListEquipmentsDto, UpdateEquipmentDto, } from './equipments.dto.js';
let EquipmentsController = class EquipmentsController {
    equipmentsService;
    constructor(equipmentsService) {
        this.equipmentsService = equipmentsService;
    }
    list(query) {
        return this.equipmentsService.list(query);
    }
    getFilters() {
        return this.equipmentsService.getFilters();
    }
    getSummary() {
        return this.equipmentsService.getSummary();
    }
    getById(id) {
        return this.equipmentsService.getById(id);
    }
    create(body) {
        return this.equipmentsService.create(body);
    }
    update(id, body, user) {
        return this.equipmentsService.update(id, body, user.id);
    }
    updateCharacteristics(id, body) {
        return this.equipmentsService.updateCharacteristics(id, body);
    }
    archive(id) {
        return this.equipmentsService.archive(id);
    }
    unarchive(id) {
        return this.equipmentsService.unarchive(id);
    }
};
__decorate([
    Get(),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ListEquipmentsDto]),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "list", null);
__decorate([
    Get('filters'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "getFilters", null);
__decorate([
    Get('summary'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "getSummary", null);
__decorate([
    Get(':id'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "getById", null);
__decorate([
    Post(),
    Roles('ADMIN'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateEquipmentDto]),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "create", null);
__decorate([
    Patch(':id'),
    Roles('ADMIN'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateEquipmentDto, Object]),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "update", null);
__decorate([
    Put(':id/characteristics'),
    Roles('ADMIN'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateEquipmentCharacteristicsDto]),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "updateCharacteristics", null);
__decorate([
    Post(':id/archive'),
    Roles('ADMIN'),
    HttpCode(HttpStatus.OK),
    __param(0, Param('id', new ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "archive", null);
__decorate([
    Post(':id/unarchive'),
    Roles('ADMIN'),
    HttpCode(HttpStatus.OK),
    __param(0, Param('id', new ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], EquipmentsController.prototype, "unarchive", null);
EquipmentsController = __decorate([
    Controller('api/equipments'),
    UseGuards(JwtAuthGuard, RolesGuard),
    __metadata("design:paramtypes", [EquipmentsService])
], EquipmentsController);
export { EquipmentsController };
//# sourceMappingURL=equipments.controller.js.map