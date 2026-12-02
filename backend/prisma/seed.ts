import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

const roles = [
  ['ADMIN', 'Administrateur de la plateforme'],
  ['RESPONSABLE', 'Responsable du patrimoine matériel'],
  ['SUPERVISEUR', 'Superviseur des opérations'],
  ['AGENT', 'Agent de gestion du matériel'],
  ['TECHNICIEN', 'Technicien de maintenance'],
] as const;

async function seed(): Promise<void> {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if ((email && !password) || (!email && password)) {
    throw new Error(
      'Set both BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD to create the initial admin.',
    );
  }
  if (password && password.length < 12) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must contain at least 12 characters.');
  }
  if (
    email &&
    (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  ) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL must be a valid email address.');
  }

  for (const [name, description] of roles) {
    await prisma.role.upsert({
      where: { name },
      update: { description },
      create: { name, description },
    });
  }

  if (!email || !password) {
    console.info('Roles seeded; no initial admin requested.');
    return;
  }

  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { name: 'ADMIN' },
    select: { id: true },
  });
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true, active: true, role: { select: { name: true } } },
  });
  if (existingUser) {
    if (existingUser.role.name !== 'ADMIN' || !existingUser.active) {
      throw new Error(
        'The bootstrap email already belongs to a non-admin or inactive account.',
      );
    }
    console.info(`Bootstrap administrator already exists: ${email}`);
    return;
  }

  await prisma.user.create({
    data: {
      email,
      passwordHash: await hash(password, 12),
      roleId: adminRole.id,
    },
  });
  console.info(`Created initial administrator: ${email}`);
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
