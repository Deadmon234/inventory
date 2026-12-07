import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

// Normalise les champs texte avant leur validation.
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Valide une catégorie de référence à créer.
export class CreateCategoryDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;
}

// Valide un département de référence à créer.
export class CreateDepartmentDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;
}

// Valide un emplacement et son rattachement hiérarchique éventuel.
export class CreateLocationDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}

// Valide les données d’un employé ou d’un stagiaire à créer.
export class CreateEmployeeDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['EMPLOYEE', 'STAGIAIRE'])
  type?: 'EMPLOYEE' | 'STAGIAIRE';

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  matricule!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstname!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastname!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  phone?: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(150)
  position?: string;
}

// Définit les champs modifiables communs aux catégories et départements.
export class UpdateCategoryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  description?: string | null;
}

// Réutilise les champs communs de modification pour un département.
export class UpdateDepartmentDto extends UpdateCategoryDto {}

// Ajoute le changement de parent aux champs modifiables d’un emplacement.
export class UpdateLocationDto extends UpdateCategoryDto {
  @IsOptional()
  @IsUUID()
  parentId?: string | null;
}

// Valide les champs modifiables d’un profil employé ou stagiaire.
export class UpdateEmployeeDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['EMPLOYEE', 'STAGIAIRE'])
  type?: 'EMPLOYEE' | 'STAGIAIRE';

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  matricule?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstname?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastname?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  phone?: string | null;

  @IsOptional()
  @IsUUID()
  departmentId?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(150)
  position?: string | null;
}

// Valide le nouvel état actif d’une référence.
export class SetReferenceActiveDto {
  @IsBoolean()
  active!: boolean;
}
