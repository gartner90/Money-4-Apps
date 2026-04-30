import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const prisma = new PrismaClient();

const NAMES = [
  'Carlos Mendez', 'Sofia Ramirez', 'Luis Garcia', 'Maria Lopez', 'Andres Torres',
  'Valentina Cruz', 'Juan Herrera', 'Camila Morales', 'Diego Jimenez', 'Isabella Vargas',
  'Sebastian Rojas', 'Daniela Castillo', 'Felipe Gutierrez', 'Natalia Reyes', 'Miguel Perez',
  'Alejandra Flores', 'Jorge Salazar', 'Mariana Rios', 'David Ortiz', 'Gabriela Navarro',
  'Pablo Diaz', 'Juliana Mendoza', 'Andres Villanueva', 'Catalina Guerrero', 'Ricardo Mora',
  'Stephanie Aguilar', 'Nicolas Vega', 'Paola Ramos', 'Cristian Soto', 'Laura Suarez',
  'Hector Ruiz', 'Monica Pena', 'Alejandro Medina', 'Diana Castro', 'Kevin Miranda',
  'Patricia Paredes', 'Roberto Espinoza', 'Angela Fuentes', 'Manuel Cabrera', 'Verónica Leal',
];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function daysAgo(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function getWeekStart(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

async function main() {
  console.log('🌱 Starting demo seed...\n');

  const passwordHash = await bcrypt.hash('password123', 10);

  // Get existing apps
  const apps = await prisma.app.findMany({ where: { isActive: true } });
  if (apps.length === 0) {
    console.log('❌ No apps found. Run the main seed first.');
    return;
  }
  console.log(`✓ Found ${apps.length} apps\n`);

  // Create 40 users
  const createdUsers: any[] = [];

  for (let i = 0; i < NAMES.length; i++) {
    const name = NAMES[i];
    const slug = name.toLowerCase().replace(/\s/g, '.').replace(/[áéíóúñ]/g, c =>
      ({ á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ñ: 'n' }[c] || c)
    );
    const email = `${slug}${i + 10}@example.com`;

    const referredByUserId = i >= 5 && createdUsers.length > 0
      ? createdUsers[randomInt(0, Math.min(i - 1, 9))].id
      : null;

    const user = await prisma.user.create({
      data: {
        email,
        fullName: name,
        passwordHash,
        isAdmin: false,
        status: 'active',
        emailVerifiedAt: daysAgo(randomInt(10, 60)),
        referredByUserId,
      },
    });

    createdUsers.push(user);
    process.stdout.write(`✓ User ${i + 1}/40: ${name}\r`);
  }

  console.log(`\n✓ Created ${createdUsers.length} users\n`);

  // Create transactions and streaks for each user
  for (const user of createdUsers) {
    const userApps = apps.slice(0, randomInt(2, apps.length));

    // Transactions over last 30 days
    for (let day = 30; day >= 0; day--) {
      const date = daysAgo(day);
      const earnedToday = randomInt(0, 3); // 0-3 transactions per day

      for (let t = 0; t < earnedToday; t++) {
        const app = userApps[randomInt(0, userApps.length - 1)];
        const amount = randomInt(1, 8);
        const txDate = new Date(date);
        txDate.setHours(randomInt(8, 22), randomInt(0, 59));

        const failed = day > 0 && Math.random() < 0.15; // 15% chance of lost day

        await prisma.pointTransaction.create({
          data: {
            userId: user.id,
            appId: app.id,
            amount,
            status: failed ? 'lost' : (day === 0 ? 'pending' : 'pending'),
            kind: 'app_reward',
            weekStart: getWeekStart(txDate),
            createdAt: txDate,
          },
        });
      }

      // Daily streak record (skip today)
      if (day > 0) {
        const streakDate = new Date(date);
        streakDate.setHours(0, 0, 0, 0);
        const pointsEarned = earnedToday * randomInt(1, 8);
        const met = pointsEarned >= 20;

        await prisma.dailyStreak.upsert({
          where: { userId_date: { userId: user.id, date: streakDate } },
          update: {},
          create: {
            userId: user.id,
            date: streakDate,
            pointsEarned,
            met,
          },
        });

        // Streak penalty for missed days
        if (!met && Math.random() < 0.3) {
          await prisma.pointTransaction.create({
            data: {
              userId: user.id,
              amount: -100,
              status: 'lost',
              kind: 'streak_penalty',
              weekStart: getWeekStart(streakDate),
              createdAt: new Date(streakDate.getTime() + 23 * 3600000),
            },
          });
        }
      }
    }

    // Referral commissions for some users
    if (Math.random() < 0.4) {
      for (let c = 0; c < randomInt(1, 5); c++) {
        await prisma.pointTransaction.create({
          data: {
            userId: user.id,
            amount: randomInt(2, 15),
            status: 'pending',
            kind: 'referral_commission',
            weekStart: getWeekStart(daysAgo(randomInt(1, 20))),
            createdAt: daysAgo(randomInt(1, 20)),
          },
        });
      }
    }

    // Withdrawal requests for some users
    if (Math.random() < 0.3) {
      const statuses = ['pending', 'approved', 'rejected'];
      const status = statuses[randomInt(0, 2)];
      await prisma.withdrawalRequest.create({
        data: {
          userId: user.id,
          amountPoints: randomInt(500, 5000),
          amountUsd: parseFloat((randomInt(5, 50)).toFixed(2)),
          pointValueUsdAtRequest: 0.01,
          payoutValue: `paypal:${user.email}`,
          status,
          rejectReason: status === 'rejected' ? 'Insufficient account verification' : null,
          createdAt: daysAgo(randomInt(1, 25)),
        },
      });
    }

    // Notifications
    const notifTypes = ['streak_broken', 'points_earned', 'withdrawal_approved', 'welcome'];
    for (let n = 0; n < randomInt(1, 4); n++) {
      const type = notifTypes[randomInt(0, notifTypes.length - 1)];
      await prisma.notification.create({
        data: {
          userId: user.id,
          type,
          title: type === 'streak_broken' ? 'Streak broken!' :
                 type === 'points_earned' ? 'Points earned!' :
                 type === 'withdrawal_approved' ? 'Withdrawal approved' : 'Welcome!',
          body: type === 'streak_broken' ? 'You missed your daily goal. -100pt penalty applied.' :
                type === 'points_earned' ? `You earned points from an app.` :
                type === 'withdrawal_approved' ? 'Your withdrawal has been processed.' : 'Welcome to Money4Apps!',
          readAt: Math.random() < 0.5 ? daysAgo(randomInt(0, 5)) : null,
          createdAt: daysAgo(randomInt(0, 15)),
        },
      });
    }
  }

  console.log('\n✅ Demo seed completed!');
  console.log(`   ${createdUsers.length} users created`);
  console.log('   Transactions, streaks, withdrawals and notifications generated');
  console.log('\n🔑 Login with any user: password = password123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
