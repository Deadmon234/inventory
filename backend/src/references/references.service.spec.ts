import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReferencesService } from './references.service.js';

describe('ReferencesService', () => {
  let service: ReferencesService;
  const transaction = {
    employee: {
      create: vi.fn(),
    },
  };
  const prisma = {
    employee: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    department: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const emailOutbox = { enqueue: vi.fn() };
  const config = { getOrThrow: vi.fn(() => 'https://inventory.example.test') };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (operation: (tx: typeof transaction) => Promise<unknown>) =>
        operation(transaction),
    );
    transaction.employee.create.mockResolvedValue({ id: 'employee-id' });
    emailOutbox.enqueue.mockResolvedValue(undefined);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferencesService,
        { provide: PrismaService, useValue: prisma },
        { provide: EmailOutboxService, useValue: emailOutbox },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = module.get(ReferencesService);
  });

  it('creates a stagiaire reference with the STAGIAIRE type', async () => {
    prisma.department.findFirst.mockResolvedValue({
      id: 'department-id',
      name: 'Opérations',
    });
    await service.createEmployee({
      type: 'STAGIAIRE',
      matricule: 'stg001',
      firstname: 'Awa',
      lastname: 'Diallo',
      email: 'AWA@EXAMPLE.TEST',
      departmentId: 'department-id',
      position: 'Assistante',
      phone: '0123456789',
    });

    expect(transaction.employee.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'STAGIAIRE',
          matricule: 'STG001',
          email: 'awa@example.test',
        }),
      }),
    );
    expect(emailOutbox.enqueue).toHaveBeenCalledWith(transaction, [
      expect.objectContaining({
        userId: null,
        recipient: 'awa@example.test',
        purpose: 'WELCOME',
        subject: expect.stringContaining('stagiaire'),
        text: expect.stringMatching(
          /Profil : stagiaire[\s\S]*Nom complet : Awa Diallo[\s\S]*Matricule : STG001[\s\S]*Département : Opérations[\s\S]*Fonction : Assistante[\s\S]*Téléphone : 0123456789/,
        ),
        html: expect.stringMatching(
          /Récapitulatif du profil[\s\S]*Matricule[\s\S]*STG001[\s\S]*Département[\s\S]*Opérations/,
        ),
      }),
    ]);
  });

  it('defaults employees without a provided type to EMPLOYEE', async () => {
    await service.createEmployee({
      matricule: 'emp001',
      firstname: 'Awa',
      lastname: 'Diallo',
      email: 'awa@example.test',
    });

    expect(transaction.employee.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'EMPLOYEE',
          matricule: 'EMP001',
        }),
      }),
    );
    expect(emailOutbox.enqueue).toHaveBeenCalledWith(transaction, [
      expect.objectContaining({
        recipient: 'awa@example.test',
        purpose: 'WELCOME',
        subject: expect.stringContaining('employé'),
        text: expect.stringContaining('Nom complet : Awa Diallo'),
        html: expect.stringContaining('Récapitulatif du profil'),
      }),
    ]);
  });

  it('updates the type of an existing employee reference', async () => {
    prisma.employee.findFirst.mockResolvedValue({
      id: 'employee-id',
      departmentId: null,
    });
    prisma.employee.update.mockResolvedValue({ id: 'employee-id' });

    await service.updateEmployee('employee-id', { type: 'STAGIAIRE' });

    expect(prisma.employee.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { type: 'STAGIAIRE' },
      }),
    );
  });
});
