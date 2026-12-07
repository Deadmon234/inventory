import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  IsString,
} from 'class-validator';

export const ASSIGNMENT_BENEFICIARY_TYPES = [
  'EMPLOYEE',
  'DEPARTMENT',
  'LOCATION',
] as const;

// Valeurs métier acceptées pour les états et les bénéficiaires d’une affectation.
export const ASSIGNMENT_STATUSES = ['ACTIVE', 'RETURNED', 'CANCELLED'] as const;

// Valide les critères de recherche et les limites de pagination des affectations.
export class ListAssignmentsDto {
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
  @IsIn(ASSIGNMENT_STATUSES)
  status?: (typeof ASSIGNMENT_STATUSES)[number];

  @IsOptional()
  @IsUUID()
  equipmentId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}

// Valide une nouvelle affectation et le seul identifiant bénéficiaire attendu.
export class CreateAssignmentDto {
  @IsUUID()
  equipmentId!: string;

  @IsIn(ASSIGNMENT_BENEFICIARY_TYPES)
  beneficiaryType!: (typeof ASSIGNMENT_BENEFICIARY_TYPES)[number];

  @ValidateIf((object) => object.beneficiaryType === 'EMPLOYEE')
  @IsUUID()
  employeeId?: string;

  @ValidateIf((object) => object.beneficiaryType === 'DEPARTMENT')
  @IsUUID()
  departmentId?: string;

  @ValidateIf((object) => object.beneficiaryType === 'LOCATION')
  @IsUUID()
  locationId?: string;

  @IsDateString()
  assignedAt!: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(5000)
  comment?: string;
}

// Valide les informations nécessaires à la restitution d’un équipement.
export class ReturnAssignmentDto {
  @IsDateString()
  returnedAt!: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(5000)
  comment?: string;
}
