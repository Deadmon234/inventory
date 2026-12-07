import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

// Valide les paramètres globaux fournis dans une mise à jour partielle.
export class UpdateSettingsDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  organizationName?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  supportEmail?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(['XOF', 'EUR'])
  currency?: 'XOF' | 'EUR';

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(['Africa/Abidjan', 'Africa/Lagos'])
  timeZone?: 'Africa/Abidjan' | 'Africa/Lagos';

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  notificationsEnabled?: boolean;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  maintenanceAlerts?: boolean;
}
