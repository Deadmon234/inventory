var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EquipmentsController } from './equipments.controller.js';
import { EquipmentsService } from './equipments.service.js';
import { EquipmentStatusService } from './equipment-status.service.js';
let EquipmentsModule = class EquipmentsModule {
};
EquipmentsModule = __decorate([
    Module({
        imports: [AuthModule],
        controllers: [EquipmentsController],
        providers: [EquipmentsService, EquipmentStatusService],
        exports: [EquipmentStatusService],
    })
], EquipmentsModule);
export { EquipmentsModule };
//# sourceMappingURL=equipments.module.js.map