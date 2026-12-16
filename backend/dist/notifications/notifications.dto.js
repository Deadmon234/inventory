var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsOptional, IsUUID, } from 'class-validator';
export const NOTIFICATION_VIEWS = ['active', 'archived', 'favorites'];
export class NotificationListQueryDto {
    view;
    cursor;
}
__decorate([
    IsOptional(),
    IsIn(NOTIFICATION_VIEWS),
    __metadata("design:type", Object)
], NotificationListQueryDto.prototype, "view", void 0);
__decorate([
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], NotificationListQueryDto.prototype, "cursor", void 0);
export const NOTIFICATION_ACTIONS = [
    'archive',
    'restore',
    'delete',
    'favorite',
    'unfavorite',
];
export class NotificationBulkActionDto {
    action;
    ids;
}
__decorate([
    IsIn(NOTIFICATION_ACTIONS),
    __metadata("design:type", Object)
], NotificationBulkActionDto.prototype, "action", void 0);
__decorate([
    IsArray(),
    ArrayMinSize(1),
    ArrayMaxSize(100),
    IsUUID(undefined, { each: true }),
    __metadata("design:type", Array)
], NotificationBulkActionDto.prototype, "ids", void 0);
//# sourceMappingURL=notifications.dto.js.map