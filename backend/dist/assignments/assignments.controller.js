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
import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query, UseGuards, } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { AssignmentsService } from './assignments.service.js';
import { CreateAssignmentDto, ListAssignmentsDto, ReturnAssignmentDto, } from './assignments.dto.js';
let AssignmentsController = class AssignmentsController {
    assignmentsService;
    constructor(assignmentsService) {
        this.assignmentsService = assignmentsService;
    }
    list(query) {
        return this.assignmentsService.list(query);
    }
    getFilters() {
        return this.assignmentsService.getFilters();
    }
    getSummary() {
        return this.assignmentsService.getSummary();
    }
    create(body, user) {
        return this.assignmentsService.create(body, user.id);
    }
    returnAssignment(id, body) {
        return this.assignmentsService.returnAssignment(id, body);
    }
};
__decorate([
    Get(),
    Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT'),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ListAssignmentsDto]),
    __metadata("design:returntype", void 0)
], AssignmentsController.prototype, "list", null);
__decorate([
    Get('filters'),
    Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AssignmentsController.prototype, "getFilters", null);
__decorate([
    Get('summary'),
    Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AssignmentsController.prototype, "getSummary", null);
__decorate([
    Post(),
    Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT'),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateAssignmentDto, Object]),
    __metadata("design:returntype", void 0)
], AssignmentsController.prototype, "create", null);
__decorate([
    Post(':id/return'),
    Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT'),
    HttpCode(HttpStatus.OK),
    __param(0, Param('id', new ParseUUIDPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ReturnAssignmentDto]),
    __metadata("design:returntype", void 0)
], AssignmentsController.prototype, "returnAssignment", null);
AssignmentsController = __decorate([
    Controller('api/assignments'),
    UseGuards(JwtAuthGuard, RolesGuard),
    __metadata("design:paramtypes", [AssignmentsService])
], AssignmentsController);
export { AssignmentsController };
//# sourceMappingURL=assignments.controller.js.map