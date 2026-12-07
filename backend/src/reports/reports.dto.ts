import { IsDateString, IsOptional, IsUUID } from 'class-validator';

// Valide la période et les références utilisées pour filtrer les rapports.
export class ReportFiltersDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @IsUUID()
  locationId?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;
}
