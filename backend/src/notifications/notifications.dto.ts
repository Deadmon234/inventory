import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsUUID,
} from 'class-validator';

export const NOTIFICATION_VIEWS = ['active', 'archived', 'favorites'] as const;

export class NotificationListQueryDto {
  @IsOptional()
  @IsIn(NOTIFICATION_VIEWS)
  view?: (typeof NOTIFICATION_VIEWS)[number];

  @IsOptional()
  @IsUUID()
  cursor?: string;
}

export const NOTIFICATION_ACTIONS = [
  'archive',
  'restore',
  'delete',
  'favorite',
  'unfavorite',
] as const;

export class NotificationBulkActionDto {
  @IsIn(NOTIFICATION_ACTIONS)
  action!: (typeof NOTIFICATION_ACTIONS)[number];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  ids!: string[];
}
