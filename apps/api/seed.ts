import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create test apps
  const apps = [
    {
      name: 'TikTok',
      description: 'Create and watch short videos',
      imageUrl: '/uploads/app-icons/tiktok.png',
      urlAndroid: 'https://play.google.com/store/apps/details?id=com.ss.android.ugc.tiktok',
      urlApple: 'https://apps.apple.com/app/tiktok/id1235601864',
      pointsMin: 10,
      pointsMax: 50,
      cooldownHours: 24,
      sortOrder: 1,
      isActive: true,
    },
    {
      name: 'Instagram',
      description: 'Share photos and connect with friends',
      imageUrl: '/uploads/app-icons/instagram.png',
      urlAndroid: 'https://play.google.com/store/apps/details?id=com.instagram.android',
      urlApple: 'https://apps.apple.com/app/instagram/id389801252',
      pointsMin: 15,
      pointsMax: 60,
      cooldownHours: 24,
      sortOrder: 2,
      isActive: true,
    },
    {
      name: 'YouTube',
      description: 'Watch and share videos',
      imageUrl: '/uploads/app-icons/youtube.png',
      urlAndroid: 'https://play.google.com/store/apps/details?id=com.google.android.youtube',
      urlApple: 'https://apps.apple.com/app/youtube-watch-listen-stream/id544007664',
      pointsMin: 20,
      pointsMax: 75,
      cooldownHours: 12,
      sortOrder: 3,
      isActive: true,
    },
    {
      name: 'Snapchat',
      description: 'Share moments with friends',
      imageUrl: '/uploads/app-icons/snapchat.png',
      urlAndroid: 'https://play.google.com/store/apps/details?id=com.snapchat.android',
      urlApple: 'https://apps.apple.com/app/snapchat/id447188041',
      pointsMin: 8,
      pointsMax: 40,
      cooldownHours: 6,
      sortOrder: 4,
      isActive: true,
    },
  ];

  for (const app of apps) {
    const createdApp = await prisma.app.create({
      data: app,
    });
    console.log(`✓ Created app: ${createdApp.name}`);
  }

  console.log('✓ Seed completed');
}

main()
  .catch((e) => {
    console.error('Error seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
