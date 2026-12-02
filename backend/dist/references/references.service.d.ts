import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCategoryDto, CreateDepartmentDto, CreateEmployeeDto, CreateLocationDto, UpdateCategoryDto, UpdateDepartmentDto, UpdateEmployeeDto, UpdateLocationDto } from './references.dto.js';
export declare class ReferencesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(): Promise<{
        categories: {
            name: string;
            id: string;
            createdAt: Date;
            active: boolean;
            description: string | null;
            code: string;
        }[];
        departments: {
            name: string;
            id: string;
            createdAt: Date;
            active: boolean;
            description: string | null;
            code: string;
            responsibleId: string | null;
        }[];
        locations: ({
            parent: {
                name: string;
                id: string;
            } | null;
        } & {
            name: string;
            id: string;
            createdAt: Date;
            active: boolean;
            description: string | null;
            code: string;
            parentId: string | null;
        })[];
        employees: ({
            department: {
                name: string;
                id: string;
            } | null;
        } & {
            id: string;
            status: string;
            createdAt: Date;
            email: string | null;
            departmentId: string | null;
            matricule: string;
            firstname: string;
            lastname: string;
            phone: string | null;
            position: string | null;
        })[];
    }>;
    createCategory(dto: CreateCategoryDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
    }>;
    createDepartment(dto: CreateDepartmentDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
        responsibleId: string | null;
    }>;
    createLocation(dto: CreateLocationDto): Promise<{
        parent: {
            name: string;
            id: string;
        } | null;
    } & {
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
        parentId: string | null;
    }>;
    createEmployee(dto: CreateEmployeeDto): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
    } & {
        id: string;
        status: string;
        createdAt: Date;
        email: string | null;
        departmentId: string | null;
        matricule: string;
        firstname: string;
        lastname: string;
        phone: string | null;
        position: string | null;
    }>;
    updateCategory(id: string, dto: UpdateCategoryDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
    }>;
    updateDepartment(id: string, dto: UpdateDepartmentDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
        responsibleId: string | null;
    }>;
    updateLocation(id: string, dto: UpdateLocationDto): Promise<{
        parent: {
            name: string;
            id: string;
        } | null;
    } & {
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
        parentId: string | null;
    }>;
    updateEmployee(id: string, dto: UpdateEmployeeDto): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
    } & {
        id: string;
        status: string;
        createdAt: Date;
        email: string | null;
        departmentId: string | null;
        matricule: string;
        firstname: string;
        lastname: string;
        phone: string | null;
        position: string | null;
    }>;
    setCategoryActive(id: string, active: boolean): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
    }>;
    setDepartmentActive(id: string, active: boolean): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
        responsibleId: string | null;
    }>;
    setLocationActive(id: string, active: boolean): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        description: string | null;
        code: string;
        parentId: string | null;
    }>;
    setEmployeeActive(id: string, active: boolean): Promise<{
        id: string;
        status: string;
        createdAt: Date;
        email: string | null;
        departmentId: string | null;
        matricule: string;
        firstname: string;
        lastname: string;
        phone: string | null;
        position: string | null;
    }>;
    private createWithUniqueCode;
    private updateWithPersistenceErrors;
    private setActive;
}
