import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface AppSettings {
  pointValueUsd: number;
  level1Percent: number;
  level2Percent: number;
  dailyStreakMin: number;
  minWithdrawalPoints: number;
  emailVerificationRequired: boolean;
  integrityStrictMode: boolean;
  pointsPerApp: number;
  cooldownHoursPerApp: number;
}

const DEFAULT_SETTINGS: Record<string, string> = {
  pointValueUsd: '0.01',
  level1Percent: '30',
  level2Percent: '10',
  dailyStreakMin: '20',
  minWithdrawalPoints: '1000',
  emailVerificationRequired: 'false',
  integrityStrictMode: 'false',
  pointsPerApp: '50',
  cooldownHoursPerApp: '24',
};

export class SettingsService {
  private settingsCache: Record<string, string> = {};
  private cacheExpiry = 0;
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  // Get all settings (with caching)
  async getAll(): Promise<AppSettings> {
    // Check cache
    if (Date.now() < this.cacheExpiry && Object.keys(this.settingsCache).length > 0) {
      return this.formatSettings(this.settingsCache);
    }

    const settings = await prisma.setting.findMany();
    const settingsMap: Record<string, string> = { ...DEFAULT_SETTINGS };

    settings.forEach((s) => {
      settingsMap[s.key] = s.value || '';
    });

    this.settingsCache = settingsMap;
    this.cacheExpiry = Date.now() + this.CACHE_TTL;

    return this.formatSettings(settingsMap);
  }

  // Get single setting
  async get(key: string): Promise<string> {
    const settings = await this.getAll();
    return (settings as any)[key] || DEFAULT_SETTINGS[key];
  }

  // Update settings
  async update(updates: Partial<Record<string, any>>, updatedBy: number) {
    const results = [];

    for (const [key, value] of Object.entries(updates)) {
      const stringValue = String(value);
      const result = await prisma.setting.upsert({
        where: { key },
        update: { value: stringValue, updatedBy },
        create: { key, value: stringValue, updatedBy },
      });
      results.push(result);
    }

    // Clear cache
    this.settingsCache = {};
    this.cacheExpiry = 0;

    return results;
  }

  // Calculate impact of changing pointValueUsd
  async calculatePriceImpact(newValue: number): Promise<{
    earnedTotal: number;
    pendingRetirals: number;
    debtNow: number;
    debtWithNewPrice: number;
    difference: number;
  }> {
    const currentPrice = parseFloat(await this.get('pointValueUsd'));

    // Total earned points
    const earnedTotal = await prisma.pointTransaction.aggregate({
      where: { status: 'earned' },
      _sum: { amount: true },
    });

    // Points in pending withdrawal requests
    const pendingRetirals = await prisma.withdrawalRequest.aggregate({
      where: { status: 'pending' },
      _sum: { amountPoints: true },
    });

    const earned = earnedTotal._sum.amount || 0;
    const pending = pendingRetirals._sum.amountPoints || 0;

    const debtNow = earned * currentPrice;
    const debtWithNewPrice = earned * newValue;
    const difference = debtWithNewPrice - debtNow;

    return {
      earnedTotal: earned,
      pendingRetirals: pending,
      debtNow,
      debtWithNewPrice,
      difference,
    };
  }

  // Private helpers
  private formatSettings(data: Record<string, string>): AppSettings {
    return {
      pointValueUsd: parseFloat(data.pointValueUsd) || 0.01,
      level1Percent: parseInt(data.level1Percent) || 30,
      level2Percent: parseInt(data.level2Percent) || 10,
      dailyStreakMin: parseInt(data.dailyStreakMin) || 20,
      minWithdrawalPoints: parseInt(data.minWithdrawalPoints) || 1000,
      emailVerificationRequired: data.emailVerificationRequired === 'true',
      integrityStrictMode: data.integrityStrictMode === 'true',
      pointsPerApp: parseInt(data.pointsPerApp) || 50,
      cooldownHoursPerApp: parseInt(data.cooldownHoursPerApp) || 24,
    };
  }
}

export const settingsService = new SettingsService();
