import { PrismaClient } from '@prisma/client';
import { hashPassword } from './src/utils/password';

const prisma = new PrismaClient();

async function main() {
  try {
    // Create first user
    const user1 = await prisma.user.create({
      data: {
        email: 'user1@example.com',
        fullName: 'User One',
        passwordHash: await hashPassword('Password123!'),
        status: 'active',
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`✓ Created user: ${user1.email} (ID: ${user1.id})`);

    // Create second user
    const user2 = await prisma.user.create({
      data: {
        email: 'user2@example.com',
        fullName: 'User Two',
        passwordHash: await hashPassword('Password123!'),
        status: 'active',
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`✓ Created user: ${user2.email} (ID: ${user2.id})`);

    console.log('✓ Seed completed');
  } catch (error) {
    console.error('Error seeding users:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
