'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Button from '@/components/Button';
import { axiosInstance, API_BASE_URL } from '@/lib/axios';
import { Smartphone, Apple } from 'lucide-react';

interface App {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  urlAndroid?: string;
  urlApple?: string;
}

const getImageUrl = (imageUrl: string | undefined) => {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http')) return imageUrl;
  return `${API_BASE_URL}${imageUrl}`;
};

interface AppProgress {
  pointsEarned: number;
  pointsLimit: number;
  pointsMin: number;
  pointsMax: number;
  cooldownHours: number;
  canEarnMore: boolean;
  hoursSinceReset: number;
  nextResetIn: number;
}

export default function AppsPage() {
  const router = useRouter();
  const [apps, setApps] = useState<App[]>([]);
  const [appProgress, setAppProgress] = useState<Record<string, AppProgress>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [earning, setEarning] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchApps();
  }, []);

  const fetchApps = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get<App[]>('/api/v1/apps');
      setApps(response.data);

      // Cargar progreso de cada app
      const progressMap: Record<string, AppProgress> = {};
      for (const app of response.data) {
        try {
          const progressResponse = await axiosInstance.get<AppProgress>(`/api/v1/apps/${app.id}/progress`);
          progressMap[app.id] = progressResponse.data;
        } catch (err) {
          console.error(`Error loading progress for app ${app.id}:`, err);
        }
      }
      setAppProgress(progressMap);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching apps:', err);
      setError(err.response?.data?.message || 'Failed to load apps');
    } finally {
      setLoading(false);
    }
  };

  const handleEarnPoints = async (appId: string) => {
    try {
      setEarning(prev => new Set([...prev, appId]));
      const response = await axiosInstance.post(`/api/v1/apps/${appId}/earn`);

      // Actualizar progreso
      const progressResponse = await axiosInstance.get<AppProgress>(`/api/v1/apps/${appId}/progress`);
      setAppProgress(prev => ({
        ...prev,
        [appId]: progressResponse.data,
      }));
    } catch (err: any) {
      console.error('Error earning points:', err);
      setError(err.response?.data?.message || 'Failed to earn points');
    } finally {
      setEarning(prev => {
        const newSet = new Set(prev);
        newSet.delete(appId);
        return newSet;
      });
    }
  };

  return (
    <div>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">Available Apps</h1>
            <p className="text-text-secondary">Earn points by downloading and using these apps</p>
          </div>
          <button
            onClick={fetchApps}
            disabled={loading}
            className="p-2 bg-bg-elevated border border-surface-accent rounded-lg text-text-secondary hover:text-brand-500 hover:border-brand-500 transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <svg
              className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300 mb-6">
            {error}
          </div>
        )}

        {/* Apps Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-bg-elevated rounded-lg border border-surface-accent p-6 animate-pulse h-64"></div>
            ))}
          </div>
        ) : apps.length === 0 ? (
          <div className="bg-bg-elevated rounded-lg border border-surface-accent p-12 text-center">
            <p className="text-text-secondary text-lg">No apps available yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {apps.map((app, index) => (
              <div
                key={app.id}
                className="bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden hover:border-brand-500 transition-all group"
              >
                <div className="relative h-32 bg-gradient-to-r from-brand-500 to-brand-600 flex items-center justify-center overflow-hidden">
                  {app.imageUrl && getImageUrl(app.imageUrl) ? (
                    <div className="relative w-24 h-24">
                      <Image
                        src={getImageUrl(app.imageUrl)!}
                        alt={app.name}
                        fill
                        unoptimized
                        priority={index === 0}
                        className="object-contain group-hover:scale-110 transition-transform"
                      />
                    </div>
                  ) : (
                    <div className="text-6xl">📱</div>
                  )}
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-text-primary mb-1">{app.name}</h3>
                  {app.description && <p className="text-xs text-text-secondary mb-3 line-clamp-2">{app.description}</p>}

                  {/* Points Progress */}
                  {appProgress[app.id] && (
                    <div className="mb-4 flex items-center gap-3">
                      <div className="relative w-12 h-12">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                          {/* Background circle */}
                          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="4" className="text-surface-accent" />
                          {/* Progress circle */}
                          <circle
                            cx="50"
                            cy="50"
                            r="45"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            strokeDasharray={`${45 * 2 * Math.PI * Math.min(1, appProgress[app.id].pointsEarned / appProgress[app.id].pointsLimit)} ${45 * 2 * Math.PI}`}
                            className="text-brand-500 transition-all"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-text-primary">
                          {Math.min(100, Math.round((appProgress[app.id].pointsEarned / appProgress[app.id].pointsLimit) * 100))}%
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-text-secondary">Points earned</p>
                        <p className="text-sm font-semibold text-text-primary">
                          {appProgress[app.id].pointsEarned} / {appProgress[app.id].pointsLimit}
                        </p>
                        {!appProgress[app.id].canEarnMore && (
                          <p className="text-xs text-text-muted">
                            Resets in {appProgress[app.id].nextResetIn}h
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 border-t border-surface-accent pt-3">
                    {app.urlAndroid && (
                      <button
                        onClick={() => {
                          if (appProgress[app.id]?.canEarnMore) {
                            handleEarnPoints(app.id);
                          } else {
                            window.open(app.urlAndroid, '_blank');
                          }
                        }}
                        disabled={earning.has(app.id)}
                        className={`text-text-secondary hover:text-brand-500 transition-colors ${
                          earning.has(app.id) ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        title={appProgress[app.id]?.canEarnMore ? 'Earn points now!' : 'Download on Google Play'}
                      >
                        <Smartphone size={20} />
                      </button>
                    )}
                    {app.urlApple && (
                      <button
                        onClick={() => {
                          if (appProgress[app.id]?.canEarnMore) {
                            handleEarnPoints(app.id);
                          } else {
                            window.open(app.urlApple, '_blank');
                          }
                        }}
                        disabled={earning.has(app.id)}
                        className={`text-text-secondary hover:text-brand-500 transition-colors ${
                          earning.has(app.id) ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        title={appProgress[app.id]?.canEarnMore ? 'Earn points now!' : 'Download on App Store'}
                      >
                        <Apple size={20} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
