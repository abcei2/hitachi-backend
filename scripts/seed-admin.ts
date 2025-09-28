import { PrismaClient, UserRole } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL ?? 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD ?? 'ChangeMe123!';
  const firstName = process.env.ADMIN_FIRST_NAME ?? 'Platform';
  const lastName = process.env.ADMIN_LAST_NAME ?? 'Admin';

  const hashedPassword = await hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: {
      password: hashedPassword,
      firstName,
      lastName,
      isActive: true,
    },
    create: {
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  console.info(`Admin user ready: ${email}`);
  console.info('Use the configured ADMIN_PASSWORD to obtain a JWT token via POST /auth/login.');
}

seedAdmin()
  .catch((error) => {
    console.error('Failed to seed admin user', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
