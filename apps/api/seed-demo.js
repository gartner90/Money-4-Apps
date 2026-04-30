import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const NAMES = [
  'Carlos Mendez', 'Sofia Ramirez', 'Luis Garcia', 'Maria Lopez', 'Andres Torres',
  'Valentina Cruz', 'Juan Herrera', 'Camila Morales', 'Diego Jimenez', 'Isabella Vargas',
  'Sebastian Rojas', 'Daniela Castillo', 'Felipe Gutierrez', 'Natalia Reyes', 'Miguel Perez',
  'Alejandra Flores', 'Jorge Salazar', 'Mariana Rios', 'David Ortiz', 'Gabriela Navarro',
  'Pablo Diaz', 'Juliana Mendoza', 'Andres Villanueva', 'Catalina Guerrero', 'Ricardo Mora',
  'Stephanie Aguilar', 'Nicolas Vega', 'Paola Ramos', 'Cristian Soto', 'Laura Suarez',
  'Hector Ruiz', 'Monica Pena', 'Alejandro Medina', 'Diana Castro', 'Kevin Miranda',
  'Patricia Paredes', 'Roberto Espinoza', 'Angela Fuentes', 'Manuel Cabrera', 'Veronica Leal',
];

const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const daysAgo = (d) => { const dt = new Date(); dt.setDate(dt.getDate() - d); return dt; };
const getWeekStart = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1));
  d.setHours(0, 0, 0, 0);
  return d;
};

const passwordHash = await bcrypt.hash('password123', 10);
const apps = await prisma.app.findMany({ where: { isActive: true } });
console.log(`Found ${apps.length} apps`);

const createdUsers = [];

for (let i = 0; i < NAMES.length; i++) {
  const name = NAMES[i];
  const slug = name.toLowerCase().replace(/\s/g, '.').replace(/[áéíóú]/g, c => ({ á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' }[c] || c));
  const email = `${slug}${i + 10}@example.com`;
  const referredByUserId = i >= 5 && createdUsers.length > 0 ? createdUsers[rnd(0, Math.min(i - 1, 9))].id : null;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) { createdUsers.push(existing); continue; }

  const user = await prisma.user.create({
    data: { email, fullName: name, passwordHash, isAdmin: false, status: 'active', emailVerifiedAt: daysAgo(rnd(10, 60)), referredByUserId },
  });
  createdUsers.push(user);
  process.stdout.write(`  User ${i + 1}/${NAMES.length}: ${name}      \r`);
}

console.log(`\nCreated ${createdUsers.length} users. Generating data...`);

for (let u = 0; u < createdUsers.length; u++) {
  const user = createdUsers[u];
  const userApps = apps.slice(0, rnd(2, apps.length));
  process.stdout.write(`  Processing user ${u + 1}/${createdUsers.length}...\r`);

  for (let day = 30; day >= 0; day--) {
    const date = daysAgo(day);
    const txCount = rnd(0, 4);

    for (let t = 0; t < txCount; t++) {
      const app = userApps[rnd(0, userApps.length - 1)];
      const txDate = new Date(date);
      txDate.setHours(rnd(8, 22), rnd(0, 59));
      await prisma.pointTransaction.create({
        data: { userId: user.id, appId: app.id, amount: rnd(1, 8), status: 'pending', kind: 'app_reward', weekStart: getWeekStart(txDate), createdAt: txDate },
      });
    }

    if (day > 0) {
      const streakDate = new Date(date);
      streakDate.setHours(0, 0, 0, 0);
      const pts = txCount * rnd(1, 8);
      const met = pts >= 20;
      try {
        await prisma.dailyStreak.create({ data: { userId: user.id, date: streakDate, pointsEarned: pts, met } });
      } catch (_) {}

      if (!met && Math.random() < 0.25) {
        await prisma.pointTransaction.create({
          data: { userId: user.id, amount: -100, status: 'lost', kind: 'streak_penalty', weekStart: getWeekStart(streakDate), createdAt: new Date(streakDate.getTime() + 23 * 3600000) },
        });
      }
    }
  }

  if (Math.random() < 0.4) {
    for (let c = 0; c < rnd(1, 5); c++) {
      const d = daysAgo(rnd(1, 20));
      await prisma.pointTransaction.create({
        data: { userId: user.id, amount: rnd(2, 15), status: 'pending', kind: 'referral_commission', weekStart: getWeekStart(d), createdAt: d },
      });
    }
  }

  if (Math.random() < 0.35) {
    const statuses = ['pending', 'approved', 'rejected'];
    const status = statuses[rnd(0, 2)];
    await prisma.withdrawalRequest.create({
      data: { userId: user.id, amountPoints: rnd(500, 5000), amountUsd: rnd(5, 50), pointValueUsdAtRequest: 0.01, payoutValue: `paypal:${user.email}`, status, rejectReason: status === 'rejected' ? 'Insufficient verification' : null, createdAt: daysAgo(rnd(1, 25)) },
    });
  }
}

console.log('\n✅ Demo seed completed!');
console.log(`   ${createdUsers.length} users created`);
console.log('   Transactions, streaks, withdrawals generated');
console.log('   Password for all users: password123');
await prisma.$disconnect();
