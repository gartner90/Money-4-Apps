import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin@123456', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@localhost' },
    update: {},
    create: {
      email: 'admin@localhost',
      fullName: 'Admin User',
      passwordHash: adminPassword,
      isAdmin: true,
      status: 'active',
      emailVerifiedAt: new Date(),
    },
  });

  console.log(`✅ Admin user created: ${admin.email}`);

  // Create test user
  const testPassword = await bcrypt.hash('Test@123456', 12);

  const testUser = await prisma.user.upsert({
    where: { email: 'test@localhost' },
    update: {},
    create: {
      email: 'test@localhost',
      fullName: 'Test User',
      passwordHash: testPassword,
      isAdmin: false,
      status: 'active',
      emailVerifiedAt: new Date(),
    },
  });

  console.log(`✅ Test user created: ${testUser.email}`);

  // Create sample settings
  const settings = [
    { key: 'pointValueUsd', value: '0.01' },
    { key: 'level1Percent', value: '30' },
    { key: 'level2Percent', value: '10' },
    { key: 'dailyStreakMin', value: '20' },
    { key: 'minWithdrawalPoints', value: '1000' },
    { key: 'emailVerificationRequired', value: 'false' },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }

  console.log(`✅ ${settings.length} settings created`);

  console.log('\n✨ Seeding completed!');
  console.log('\n📝 Test credentials:');
  console.log('   Admin: admin@localhost / Admin@123456');
  console.log('   User: test@localhost / Test@123456');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
