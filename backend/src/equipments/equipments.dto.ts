import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
  ValidateIf,
} from 'class-validator';

export const EQUIPMENT_OPERATING_STATUSES = [
  'FUNCTIONAL',
  'DEFECTIVE',
  'MAINTENANCE',
  'OUT_OF_SERVICE',
] as const;

export const EQUIPMENT_ADMINISTRATIVE_STATUSES = [
  'ACTIVE',
  'RESERVED',
  'ARCHIVED',
] as const;

export const EQUIPMENT_AVAILABILITY_FILTERS = [
  'AVAILABLE',
  'ASSIGNED',
  'MAINTENANCE',
  'OUT_OF_SERVICE',
] as const;

// Regroupe les champs facultatifs partagés par la création et la modification.
class EquipmentOptionalFieldsDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  brand?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  model?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  serialNumber?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @IsDateString()
  acquisitionDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  owner?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  acquisitionPrice?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  warrantyMonths?: number | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(EQUIPMENT_OPERATING_STATUSES)
  operatingStatus?: (typeof EQUIPMENT_OPERATING_STATUSES)[number];

  @IsOptional()
  @IsUUID()
  departmentId?: string | null;

  @IsOptional()
  @IsUUID()
  locationId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  comment?: string | null;
}

// Valide les champs obligatoires d’un nouvel équipement.
export class CreateEquipmentDto extends EquipmentOptionalFieldsDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @IsUUID()
  categoryId!: string;
}

// Valide les champs modifiables fournis lors d’une mise à jour partielle.
export class UpdateEquipmentDto extends EquipmentOptionalFieldsDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code?: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID()
  categoryId?: string;
}

// Valide une caractéristique libre de l’équipement.
export class EquipmentCharacteristicDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  value!: string;
}

// Valide la liste complète de caractéristiques à remplacer.
export class UpdateEquipmentCharacteristicsDto {
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => EquipmentCharacteristicDto)
  characteristics!: EquipmentCharacteristicDto[];
}

// Valide les filtres de recherche et la pagination de l’inventaire.
export class ListEquipmentsDto {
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
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsIn(EQUIPMENT_OPERATING_STATUSES)
  operatingStatus?: (typeof EQUIPMENT_OPERATING_STATUSES)[number];

  @IsOptional()
  @IsIn(EQUIPMENT_ADMINISTRATIVE_STATUSES)
  administrativeStatus?: (typeof EQUIPMENT_ADMINISTRATIVE_STATUSES)[number];

  @IsOptional()
  @IsUUID()
  locationId?: string;

  @IsOptional()
  @IsIn(EQUIPMENT_AVAILABILITY_FILTERS)
  availability?: (typeof EQUIPMENT_AVAILABILITY_FILTERS)[number];
}
