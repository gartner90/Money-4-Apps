import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.update({
    where: { email: 'user1@example.com' },
    data: { isAdmin: true },
  });
  console.log(`✓ Set admin status for ${user.email}`);
  await prisma.$disconnect();
}

main();
