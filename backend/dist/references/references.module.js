var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EmailModule } from '../email/email.module.js';
import { ReferencesController } from './references.controller.js';
import { ReferencesService } from './references.service.js';
let ReferencesModule = class ReferencesModule {
};
ReferencesModule = __decorate([
    Module({
        imports: [AuthModule, EmailModule],
        controllers: [ReferencesController],
        providers: [ReferencesService],
    })
], ReferencesModule);
export { ReferencesModule };
//# sourceMappingURL=references.module.js.map