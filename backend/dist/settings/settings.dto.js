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
import { IsBoolean, IsEmail, IsIn, IsString, MaxLength, MinLength, ValidateIf, } from 'class-validator';
export class UpdateSettingsDto {
    organizationName;
    supportEmail;
    currency;
    timeZone;
    notificationsEnabled;
    maintenanceAlerts;
}
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    MinLength(1),
    MaxLength(150),
    __metadata("design:type", String)
], UpdateSettingsDto.prototype, "organizationName", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value),
    IsEmail(),
    MaxLength(255),
    __metadata("design:type", String)
], UpdateSettingsDto.prototype, "supportEmail", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsIn(['XOF', 'EUR']),
    __metadata("design:type", String)
], UpdateSettingsDto.prototype, "currency", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsIn(['Africa/Abidjan', 'Africa/Lagos']),
    __metadata("design:type", String)
], UpdateSettingsDto.prototype, "timeZone", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsBoolean(),
    __metadata("design:type", Boolean)
], UpdateSettingsDto.prototype, "notificationsEnabled", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsBoolean(),
    __metadata("design:type", Boolean)
], UpdateSettingsDto.prototype, "maintenanceAlerts", void 0);
//# sourceMappingURL=settings.dto.js.map