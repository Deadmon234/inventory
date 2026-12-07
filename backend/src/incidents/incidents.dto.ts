import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const INCIDENT_STATUSES = [
  'NEW',
  'DIAGNOSIS',
  'WAITING_PARTS',
  'RESOLVED',
  'CLOSED',
] as const;

export const INCIDENT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

// Valide les filtres et la pagination de la liste d’incidents.
export class ListIncidentsDto {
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
  @IsIn(INCIDENT_STATUSES)
  status?: (typeof INCIDENT_STATUSES)[number];

  @IsOptional()
  @IsIn(INCIDENT_PRIORITIES)
  priority?: (typeof INCIDENT_PRIORITIES)[number];

  @IsOptional()
  @IsUUID()
  equipmentId?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  q?: string;
}

// Valide la description initiale d’un incident déclaré.
export class CreateIncidentDto {
  @IsUUID()
  equipmentId!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  problemType!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description!: string;

  @IsOptional()
  @IsIn(INCIDENT_PRIORITIES)
  priority?: (typeof INCIDENT_PRIORITIES)[number];
}

// Valide la transition demandée et le commentaire d’historique éventuel.
export class UpdateIncidentStatusDto {
  @IsIn(INCIDENT_STATUSES)
  status!: (typeof INCIDENT_STATUSES)[number];

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(5000)
  comment?: string;
}

// Valide l’identifiant du technicien à attribuer à l’incident.
export class AssignIncidentTechnicianDto {
  @IsUUID()
  technicianId!: string;
}
