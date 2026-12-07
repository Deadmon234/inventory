import { CreateCategoryDto, CreateDepartmentDto, CreateEmployeeDto, CreateLocationDto, SetReferenceActiveDto, UpdateCategoryDto, UpdateDepartmentDto, UpdateEmployeeDto, UpdateLocationDto } from './references.dto.js';
import { ReferencesService } from './references.service.js';
export declare class ReferencesController {
    private readonly referencesService;
    constructor(referencesService: ReferencesService);
    list(): Promise<{
        categories: {
            name: string;
            id: string;
            createdAt: Date;
            active: boolean;
            deletedAt: Date | null;
            description: string | null;
            code: string;
        }[];
        departments: {
            name: string;
            id: string;
            createdAt: Date;
            active: boolean;
            deletedAt: Date | null;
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
            deletedAt: Date | null;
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
            deletedAt: Date | null;
            departmentId: string | null;
            matricule: string;
            firstname: string;
            lastname: string;
            phone: string | null;
            type: string;
            position: string | null;
        })[];
    }>;
    createCategory(body: CreateCategoryDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
    }>;
    createDepartment(body: CreateDepartmentDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
        responsibleId: string | null;
    }>;
    createLocation(body: CreateLocationDto): Promise<{
        parent: {
            name: string;
            id: string;
        } | null;
    } & {
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
        parentId: string | null;
    }>;
    createEmployee(body: CreateEmployeeDto): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
    } & {
        id: string;
        status: string;
        createdAt: Date;
        email: string | null;
        deletedAt: Date | null;
        departmentId: string | null;
        matricule: string;
        firstname: string;
        lastname: string;
        phone: string | null;
        type: string;
        position: string | null;
    }>;
    updateCategory(id: string, body: UpdateCategoryDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
    }>;
    updateDepartment(id: string, body: UpdateDepartmentDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
        responsibleId: string | null;
    }>;
    updateLocation(id: string, body: UpdateLocationDto): Promise<{
        parent: {
            name: string;
            id: string;
        } | null;
    } & {
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
        parentId: string | null;
    }>;
    updateEmployee(id: string, body: UpdateEmployeeDto): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
    } & {
        id: string;
        status: string;
        createdAt: Date;
        email: string | null;
        deletedAt: Date | null;
        departmentId: string | null;
        matricule: string;
        firstname: string;
        lastname: string;
        phone: string | null;
        type: string;
        position: string | null;
    }>;
    setCategoryActive(id: string, body: SetReferenceActiveDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
    }>;
    setDepartmentActive(id: string, body: SetReferenceActiveDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
        responsibleId: string | null;
    }>;
    setLocationActive(id: string, body: SetReferenceActiveDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        active: boolean;
        deletedAt: Date | null;
        description: string | null;
        code: string;
        parentId: string | null;
    }>;
    setEmployeeActive(id: string, body: SetReferenceActiveDto): Promise<{
        id: string;
        status: string;
        createdAt: Date;
        email: string | null;
        deletedAt: Date | null;
        departmentId: string | null;
        matricule: string;
        firstname: string;
        lastname: string;
        phone: string | null;
        type: string;
        position: string | null;
    }>;
}
