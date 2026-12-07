import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { APP_ROLES } from '../auth/auth.types.js';

// Valide la recherche, le rôle et la pagination des comptes.
export class ListUsersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsIn(APP_ROLES)
  role?: (typeof APP_ROLES)[number];
}

// Valide l’adresse et le rôle du compte à créer.
export class CreateUserDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsIn(APP_ROLES)
  role!: (typeof APP_ROLES)[number];
}

// Valide les changements de rôle ou d’activation d’un compte.
export class UpdateUserDto {
  @IsOptional()
  @IsIn(APP_ROLES)
  role?: (typeof APP_ROLES)[number];

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
