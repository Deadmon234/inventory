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
import { AssignIncidentTechnicianDto, CreateIncidentDto, ListIncidentsDto, UpdateIncidentStatusDto, } from './incidents.dto.js';
import { IncidentsService } from './incidents.service.js';
let IncidentsController = class IncidentsController {
    incidentsService;
    constructor(incidentsService) {
        this.incidentsService = incidentsService;
    }
    list(query) {
        return this.incidentsService.list(query);
    }
    getFilters() {
        return this.incidentsService.getFilters();
    }
    getSummary() {
        return this.incidentsService.getSummary();
    }
    getById(id) {
        return this.incidentsService.getById(id);
    }
    create(body, user) {
        return this.incidentsService.create(body, user);
    }
    updateStatus(id, body, user) {
        return this.incidentsService.updateStatus(id, body, user);
    }
    assignTechnician(id, body, user) {
        return this.incidentsService.assignTechnician(id, body, user);
    }
};
__decorate([
    Get(),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ListIncidentsDto]),
    __metadata("design:returntype", void 0)
], IncidentsController.prototype, "list", null);
__decorate([
    Get('filters'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], IncidentsController.prototype, "getFilters", null);
__decorate([
    Get('summary'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], IncidentsController.prototype, "getSummary", null);
__decorate([
    Get(':id'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IncidentsController.prototype, "getById", null);
__decorate([
    Post(),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateIncidentDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentsController.prototype, "create", null);
__decorate([
    Patch(':id/status'),
    Roles('ADMIN', 'TECHNICIEN'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateIncidentStatusDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentsController.prototype, "updateStatus", null);
__decorate([
    Patch(':id/technician'),
    Roles('ADMIN'),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, AssignIncidentTechnicianDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentsController.prototype, "assignTechnician", null);
IncidentsController = __decorate([
    Controller('api/incidents'),
    UseGuards(JwtAuthGuard, RolesGuard),
    __metadata("design:paramtypes", [IncidentsService])
], IncidentsController);
export { IncidentsController };
//# sourceMappingURL=incidents.controller.js.map