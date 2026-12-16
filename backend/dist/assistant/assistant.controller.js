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
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AssistantChatDto } from './assistant.dto.js';
import { AssistantService } from './assistant.service.js';
let AssistantController = class AssistantController {
    assistantService;
    constructor(assistantService) {
        this.assistantService = assistantService;
    }
    chat(input, user) {
        return this.assistantService.reply(input, user.role);
    }
};
__decorate([
    Post('chat'),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [AssistantChatDto, Object]),
    __metadata("design:returntype", void 0)
], AssistantController.prototype, "chat", null);
AssistantController = __decorate([
    Controller('api/assistant'),
    UseGuards(JwtAuthGuard),
    __metadata("design:paramtypes", [AssistantService])
], AssistantController);
export { AssistantController };
//# sourceMappingURL=assistant.controller.js.map