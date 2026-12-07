import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('validates login input before attempting authentication', () => {
    return request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: '' })
      .expect(400);
  });

  it('rejects credentials that do not match an account', () => {
    return request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'unknown@peex.example',
        password: 'valid-shaped-password',
      })
      .expect(401);
  });

  it('requires authentication for the current-user endpoint', () => {
    return request(app.getHttpServer()).get('/api/auth/me').expect(401);
  });

  it('authenticates, returns the current user, then revokes the access token', async () => {
    const prisma = app.get(PrismaService);
    const adminRole = await prisma.role.findUnique({
      where: { name: 'ADMIN' },
      select: { id: true },
    });
    if (!adminRole) {
      throw new Error('Run npm run db:seed before the auth end-to-end tests.');
    }

    const email = `auth-e2e-${randomUUID()}@peex.example`;
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hash('valid-e2e-password', 4),
        roleId: adminRole.id,
      },
    });

    try {
      const login = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email, password: 'valid-e2e-password' })
        .expect(200);
      const accessToken = login.body.accessToken as string;
      expect(login.body.user).toEqual({
        id: user.id,
        email,
        role: 'ADMIN',
      });

      await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect({ id: user.id, email, role: 'ADMIN' });

      await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(401);
    } finally {
      await prisma.user.delete({ where: { id: user.id } });
    }
  });

  it('runs the equipment, assignment, incident and maintenance workflow', async () => {
    const prisma = app.get(PrismaService);
    const [adminRole, technicianRole] = await Promise.all([
      prisma.role.findUnique({
        where: { name: 'ADMIN' },
        select: { id: true },
      }),
      prisma.role.findUnique({
        where: { name: 'TECHNICIEN' },
        select: { id: true },
      }),
    ]);
    if (!adminRole || !technicianRole) {
      throw new Error(
        'Run npm run db:seed before the workflow end-to-end test.',
      );
    }

    const suffix = randomUUID();
    const actorIds: string[] = [];
    const entityIds: string[] = [];
    let categoryId: string | undefined;
    let departmentId: string | undefined;
    let locationId: string | undefined;
    let employeeId: string | undefined;
    let equipmentId: string | undefined;
    let assignmentId: string | undefined;
    let incidentId: string | undefined;
    let maintenanceId: string | undefined;

    try {
      const admin = await prisma.user.create({
        data: {
          email: `workflow-admin-${suffix}@peex.example`,
          passwordHash: await hash('valid-workflow-password', 4),
          roleId: adminRole.id,
        },
      });
      actorIds.push(admin.id);
      const technician = await prisma.user.create({
        data: {
          email: `workflow-technician-${suffix}@peex.example`,
          passwordHash: await hash('valid-workflow-password', 4),
          roleId: technicianRole.id,
        },
      });
      actorIds.push(technician.id);

      const login = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: admin.email,
          password: 'valid-workflow-password',
        })
        .expect(200);
      const token = login.body.accessToken as string;
      const auth = { Authorization: `Bearer ${token}` };

      const categoryResponse = await request(app.getHttpServer())
        .post('/api/references/categories')
        .set(auth)
        .send({ code: `E2E-${suffix.slice(0, 8)}`, name: 'Workflow category' })
        .expect(201);
      categoryId = categoryResponse.body.id as string;
      entityIds.push(categoryId);

      await request(app.getHttpServer())
        .patch(`/api/references/categories/${categoryId}`)
        .set(auth)
        .send({ name: 'Updated workflow category' })
        .expect(200)
        .expect(({ body }) => {
          expect(body.name).toBe('Updated workflow category');
        });

      await request(app.getHttpServer())
        .patch(`/api/references/categories/${categoryId}/active`)
        .set(auth)
        .send({ active: false })
        .expect(200)
        .expect(({ body }) => {
          expect(body.active).toBe(false);
        });

      await request(app.getHttpServer())
        .get('/api/references')
        .set(auth)
        .expect(200)
        .expect(({ body }) => {
          expect(
            body.categories.find(
              (category: { id: string }) => category.id === categoryId,
            )?.active,
          ).toBe(false);
        });

      await request(app.getHttpServer())
        .patch(`/api/references/categories/${categoryId}/active`)
        .set(auth)
        .send({ active: true })
        .expect(200);

      const departmentResponse = await request(app.getHttpServer())
        .post('/api/references/departments')
        .set(auth)
        .send({
          code: `E2E-${suffix.slice(8, 16)}`,
          name: 'Workflow department',
        })
        .expect(201);
      departmentId = departmentResponse.body.id as string;
      entityIds.push(departmentId);

      await request(app.getHttpServer())
        .patch(`/api/references/departments/${departmentId}`)
        .set(auth)
        .send({ name: 'Updated workflow department' })
        .expect(200)
        .expect(({ body }) => {
          expect(body.name).toBe('Updated workflow department');
        });

      const locationResponse = await request(app.getHttpServer())
        .post('/api/references/locations')
        .set(auth)
        .send({
          code: `E2E-${suffix.slice(16, 24)}`,
          name: 'Workflow location',
        })
        .expect(201);
      locationId = locationResponse.body.id as string;
      entityIds.push(locationId);

      await request(app.getHttpServer())
        .patch(`/api/references/locations/${locationId}`)
        .set(auth)
        .send({ name: 'Updated workflow location' })
        .expect(200)
        .expect(({ body }) => {
          expect(body.name).toBe('Updated workflow location');
        });

      const employeeResponse = await request(app.getHttpServer())
        .post('/api/references/employees')
        .set(auth)
        .send({
          matricule: `E2E-${suffix.slice(24, 32)}`,
          firstname: 'Workflow',
          lastname: 'Beneficiary',
          departmentId,
        })
        .expect(201);
      employeeId = employeeResponse.body.id as string;
      entityIds.push(employeeId);

      await request(app.getHttpServer())
        .patch(`/api/references/employees/${employeeId}`)
        .set(auth)
        .send({ firstname: 'Updated workflow' })
        .expect(200)
        .expect(({ body }) => {
          expect(body.firstname).toBe('Updated workflow');
        });

      const equipmentResponse = await request(app.getHttpServer())
        .post('/api/equipments')
        .set(auth)
        .send({
          name: 'Workflow equipment',
          categoryId,
          departmentId,
          locationId,
        })
        .expect(201);
      expect(equipmentResponse.body.code).toMatch(/^PEEX-\d{5,}$/);
      equipmentId = equipmentResponse.body.id as string;
      entityIds.push(equipmentId);

      const assignmentResponse = await request(app.getHttpServer())
        .post('/api/assignments')
        .set(auth)
        .send({
          equipmentId,
          beneficiaryType: 'EMPLOYEE',
          employeeId,
          assignedAt: new Date().toISOString(),
        })
        .expect(201);
      assignmentId = assignmentResponse.body.id as string;
      entityIds.push(assignmentId);

      const incidentResponse = await request(app.getHttpServer())
        .post('/api/incidents')
        .set(auth)
        .send({
          equipmentId,
          problemType: 'Workflow test',
          description: 'Incident created by the end-to-end workflow test.',
          priority: 'HIGH',
        })
        .expect(201);
      incidentId = incidentResponse.body.id as string;
      entityIds.push(incidentId);

      await request(app.getHttpServer())
        .patch(`/api/incidents/${incidentId}/technician`)
        .set(auth)
        .send({ technicianId: technician.id })
        .expect(200)
        .expect(({ body }) => {
          expect(body.technicianId).toBe(technician.id);
        });

      const technicianLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: technician.email,
          password: 'valid-workflow-password',
        })
        .expect(200);
      const technicianAuth = {
        Authorization: `Bearer ${technicianLogin.body.accessToken as string}`,
      };
      await request(app.getHttpServer())
        .patch(`/api/incidents/${incidentId}/status`)
        .set(technicianAuth)
        .send({ status: 'DIAGNOSIS' })
        .expect(200);

      const maintenanceResponse = await request(app.getHttpServer())
        .post('/api/maintenance')
        .set(auth)
        .send({
          equipmentId,
          incidentId,
          technicianId: technician.id,
          plannedAt: new Date(Date.now() + 60_000).toISOString(),
          interventionType: 'Workflow repair',
        })
        .expect(201);
      maintenanceId = maintenanceResponse.body.id as string;
      entityIds.push(maintenanceId);

      await request(app.getHttpServer())
        .patch(`/api/maintenance/${maintenanceId}`)
        .set(auth)
        .send({ status: 'IN_PROGRESS' })
        .expect(200)
        .expect(({ body }) => {
          expect(body.status).toBe('IN_PROGRESS');
          expect(body.incidentId).toBe(incidentId);
          expect(body.equipmentId).toBe(equipmentId);
        });

      await request(app.getHttpServer())
        .patch(`/api/maintenance/${maintenanceId}`)
        .set(auth)
        .send({ status: 'COMPLETED', result: 'REPAIRED' })
        .expect(200)
        .expect(({ body }) => {
          expect(body.status).toBe('COMPLETED');
          expect(body.endedAt).toBeTruthy();
        });

      await request(app.getHttpServer())
        .patch(`/api/incidents/${incidentId}/status`)
        .set(auth)
        .send({ status: 'RESOLVED' })
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/api/incidents/${incidentId}/status`)
        .set(auth)
        .send({ status: 'CLOSED' })
        .expect(200);

      await request(app.getHttpServer())
        .post(`/api/assignments/${assignmentId}/return`)
        .set(auth)
        .send({ returnedAt: new Date().toISOString() })
        .expect(200)
        .expect(({ body }) => {
          expect(body.status).toBe('RETURNED');
        });
    } finally {
      if (actorIds.length || entityIds.length) {
        await prisma.auditLog.deleteMany({
          where: {
            OR: [
              ...(actorIds.length ? [{ userId: { in: actorIds } }] : []),
              ...(entityIds.length ? [{ entityId: { in: entityIds } }] : []),
            ],
          },
        });
      }
      if (maintenanceId)
        await prisma.maintenanceRecord.deleteMany({
          where: { id: maintenanceId },
        });
      if (incidentId)
        await prisma.incident.deleteMany({ where: { id: incidentId } });
      if (assignmentId)
        await prisma.assignment.deleteMany({ where: { id: assignmentId } });
      if (equipmentId)
        await prisma.equipment.deleteMany({ where: { id: equipmentId } });
      if (employeeId)
        await prisma.employee.deleteMany({ where: { id: employeeId } });
      if (locationId)
        await prisma.location.deleteMany({ where: { id: locationId } });
      if (departmentId)
        await prisma.department.deleteMany({ where: { id: departmentId } });
      if (categoryId)
        await prisma.category.deleteMany({ where: { id: categoryId } });
      if (actorIds.length) {
        await prisma.user.deleteMany({ where: { id: { in: actorIds } } });
      }
    }
  });

  afterEach(async () => {
    await app.close();
  });
});
