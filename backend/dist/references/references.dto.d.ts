export declare class CreateCategoryDto {
    code: string;
    name: string;
    description?: string;
}
export declare class CreateDepartmentDto {
    code: string;
    name: string;
    description?: string;
}
export declare class CreateLocationDto {
    code: string;
    name: string;
    description?: string;
    parentId?: string;
}
export declare class CreateEmployeeDto {
    type?: 'EMPLOYEE' | 'STAGIAIRE';
    matricule: string;
    firstname: string;
    lastname: string;
    email: string;
    phone?: string;
    departmentId?: string;
    position?: string;
}
export declare class UpdateCategoryDto {
    code?: string;
    name?: string;
    description?: string | null;
}
export declare class UpdateDepartmentDto extends UpdateCategoryDto {
}
export declare class UpdateLocationDto extends UpdateCategoryDto {
    parentId?: string | null;
}
export declare class UpdateEmployeeDto {
    type?: 'EMPLOYEE' | 'STAGIAIRE';
    matricule?: string;
    firstname?: string;
    lastname?: string;
    email?: string | null;
    phone?: string | null;
    departmentId?: string | null;
    position?: string | null;
}
export declare class SetReferenceActiveDto {
    active: boolean;
}
