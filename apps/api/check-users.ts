import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, isAdmin: true }
  });
  console.log('Users in DB:', users);
  await prisma.$disconnect();
}

main();
