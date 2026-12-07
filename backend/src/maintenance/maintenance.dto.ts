import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const MAINTENANCE_STATUSES = [
  'PLANNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const;

// Valide les filtres et la pagination de la liste des interventions.
export class ListMaintenanceDto {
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
  @IsIn(MAINTENANCE_STATUSES)
  status?: (typeof MAINTENANCE_STATUSES)[number];

  @IsOptional()
  @IsUUID()
  equipmentId?: string;

  @IsOptional()
  @IsUUID()
  incidentId?: string;

  @IsOptional()
  @IsUUID()
  technicianId?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  q?: string;
}

// Valide la planification et les informations initiales d’une intervention.
export class CreateMaintenanceDto {
  @IsUUID()
  equipmentId!: string;

  @IsOptional()
  @IsUUID()
  incidentId?: string;

  @IsOptional()
  @IsUUID()
  technicianId?: string;

  @IsDateString()
  plannedAt!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  interventionType!: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  diagnosis?: string | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  actions?: string | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  replacedParts?: string | null;

  @IsOptional()
  @Transform(({ value }) =>
    value === undefined || value === null || value === '' ? value : Number(value),
  )
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  repairCost?: number | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(30)
  result?: string | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  comment?: string | null;
}

// Valide les champs opérationnels modifiables d’une intervention.
export class UpdateMaintenanceDto {
  @IsOptional()
  @IsIn(MAINTENANCE_STATUSES)
  status?: (typeof MAINTENANCE_STATUSES)[number];

  @IsOptional()
  @IsDateString()
  plannedAt?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  interventionType?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  diagnosis?: string | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  actions?: string | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  replacedParts?: string | null;

  @IsOptional()
  @Transform(({ value }) =>
    value === undefined || value === null || value === '' ? value : Number(value),
  )
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  repairCost?: number | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(30)
  result?: string | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  comment?: string | null;
}

// Valide l’identifiant du technicien affecté à l’intervention.
export class AssignMaintenanceTechnicianDto {
  @IsUUID()
  technicianId!: string;
}
