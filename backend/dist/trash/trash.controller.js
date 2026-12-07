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
import { Controller, Delete, Get, Param, ParseUUIDPipe, Patch, UseGuards, } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { TrashService } from './trash.service.js';
let TrashController = class TrashController {
    trashService;
    constructor(trashService) {
        this.trashService = trashService;
    }
    list(user) {
        return this.trashService.list(user);
    }
    moveToTrash(type, id, user) {
        return this.trashService.moveToTrash(type, id, user);
    }
    restore(type, id, user) {
        return this.trashService.restore(type, id, user);
    }
    permanentlyDelete(type, id, user) {
        return this.trashService.permanentlyDelete(type, id, user);
    }
};
__decorate([
    Get(),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TrashController.prototype, "list", null);
__decorate([
    Delete(':type/:id'),
    __param(0, Param('type')),
    __param(1, Param('id', new ParseUUIDPipe())),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], TrashController.prototype, "moveToTrash", null);
__decorate([
    Patch(':type/:id/restore'),
    __param(0, Param('type')),
    __param(1, Param('id', new ParseUUIDPipe())),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], TrashController.prototype, "restore", null);
__decorate([
    Delete(':type/:id/permanent'),
    Roles('ADMIN'),
    __param(0, Param('type')),
    __param(1, Param('id', new ParseUUIDPipe())),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], TrashController.prototype, "permanentlyDelete", null);
TrashController = __decorate([
    Controller('api/trash'),
    UseGuards(JwtAuthGuard, RolesGuard),
    __metadata("design:paramtypes", [TrashService])
], TrashController);
export { TrashController };
//# sourceMappingURL=trash.controller.js.map