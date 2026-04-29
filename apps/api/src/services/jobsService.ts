import { pointService } from './pointService';
import { settlementService } from './settlementService';
import { prizeService } from './prizeService';

export class JobsService {
  private jobs: Map<string, { interval: NodeJS.Timer; name: string }> = new Map();

  startJobs() {
    console.log('🕐 Starting background jobs...\n');

    // Daily streak processing at 05:00 UTC (00:00 Colombia time)
    this.scheduleDailyJob('processDailyStreak', 5, 0, () => {
      console.log('🔄 Running daily streak processing...');
      pointService.processDailyStreak().catch((err) => {
        console.error('❌ Error processing daily streak:', err);
      });
    });

    // Weekly settlement at 05:00 UTC every Monday (00:00 Colombia time)
    this.scheduleWeeklyJob('weeklySettlement', 1, 5, 0, () => {
      console.log('📊 Running weekly settlement...');
      const weekStart = this.getWeekStart(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
      settlementService.processWeeklySettlement(weekStart).catch((err) => {
        console.error('❌ Error processing weekly settlement:', err);
      });
    });

    // Weekly prize assignment at 05:15 UTC every Monday
    this.scheduleWeeklyJob('weeklyPrizes', 1, 5, 15, () => {
      console.log('🏆 Running weekly prize assignment...');
      const weekStart = this.getWeekStart(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
      prizeService.assignPrizesForWeek(weekStart).catch((err) => {
        console.error('❌ Error assigning weekly prizes:', err);
      });
    });
  }

  // Schedule a job to run daily at a specific UTC hour and minute
  private scheduleDailyJob(jobName: string, utcHour: number, utcMinute: number, callback: () => void) {
    const now = new Date();
    const nextRun = new Date();
    nextRun.setUTCHours(utcHour, utcMinute, 0, 0);

    // If the time has already passed today, schedule for tomorrow
    if (nextRun <= now) {
      nextRun.setUTCDate(nextRun.getUTCDate() + 1);
    }

    const delay = nextRun.getTime() - now.getTime();

    // First run scheduled
    const timeoutId = setTimeout(() => {
      callback();
      // Then schedule recurring every 24 hours
      const intervalId = setInterval(callback, 24 * 60 * 60 * 1000);
      this.jobs.set(jobName, { interval: intervalId, name: jobName });
    }, delay);

    console.log(`⏰ Job "${jobName}" scheduled for ${nextRun.toISOString()} (in ${(delay / 1000).toFixed(0)}s)`);
  }

  // Schedule a job to run weekly at a specific day and time
  private scheduleWeeklyJob(jobName: string, dayOfWeek: number, utcHour: number, utcMinute: number, callback: () => void) {
    const now = new Date();
    const nextRun = new Date();

    nextRun.setUTCHours(utcHour, utcMinute, 0, 0);

    // Find next occurrence of the specified day (1=Monday)
    const currentDay = nextRun.getUTCDay();
    const daysUntil = (dayOfWeek - (currentDay === 0 ? 7 : currentDay) + 7) % 7;

    if (daysUntil === 0 && nextRun <= now) {
      nextRun.setUTCDate(nextRun.getUTCDate() + 7);
    } else {
      nextRun.setUTCDate(nextRun.getUTCDate() + daysUntil);
    }

    const delay = nextRun.getTime() - now.getTime();

    // First run scheduled
    const timeoutId = setTimeout(() => {
      callback();
      // Then schedule recurring every 7 days
      const intervalId = setInterval(callback, 7 * 24 * 60 * 60 * 1000);
      this.jobs.set(jobName, { interval: intervalId, name: jobName });
    }, delay);

    console.log(`⏰ Job "${jobName}" scheduled for ${nextRun.toISOString()} (in ${(delay / 1000).toFixed(0)}s)`);
  }

  // Helper to get week start
  private getWeekStart(date: Date): Date {
    const d = new Date(date);
    d.setUTCHours(d.getUTCHours() - 5); // Colombia timezone

    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    monday.setUTCHours(0, 0, 0, 0);

    return monday;
  }

  stopJobs() {
    console.log('\n🛑 Stopping background jobs...');
    this.jobs.forEach(({ interval, name }) => {
      clearInterval(interval);
      console.log(`✓ Stopped job: ${name}`);
    });
  }
}

export const jobsService = new JobsService();
