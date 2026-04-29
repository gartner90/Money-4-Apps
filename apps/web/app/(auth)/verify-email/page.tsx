'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import axiosInstance from '@/lib/axios';
import FormError from '@/components/FormError';

export default function VerifyEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    const verifyEmail = async () => {
      const token = searchParams.get('token');
      const isRegistered = searchParams.get('registered');

      if (isRegistered) {
        setRegistered(true);
        setLoading(false);
        return;
      }

      if (!token) {
        setError('No verification token provided');
        setLoading(false);
        return;
      }

      try {
        await axiosInstance.get(`/api/v1/auth/verify-email?token=${token}`);
        setSuccess(true);
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Email verification failed');
      } finally {
        setLoading(false);
      }
    };

    verifyEmail();
  }, [searchParams, router]);

  return (
    <div className="bg-bg-elevated rounded-lg shadow-lg p-8 border border-surface-accent text-center">
      <h1 className="text-3xl font-bold mb-8 bg-gradient-hero bg-clip-text text-transparent">
        Money4Apps
      </h1>

      {loading && (
        <>
          <h2 className="text-2xl font-semibold mb-4 text-text-primary">Verifying Email...</h2>
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
        </>
      )}

      {!loading && registered && (
        <>
          <h2 className="text-2xl font-semibold mb-4 text-text-primary">Check Your Email</h2>
          <p className="text-text-secondary mb-4">
            We've sent you a verification link. Click the link in your email to verify your account.
          </p>
          <p className="text-text-muted mb-6">
            Once verified, you can sign in with your email and password.
          </p>
          <Link href="/login" className="inline-block px-6 py-2 bg-brand-500 hover:bg-brand-700 text-white rounded font-semibold transition-colors">
            Go to Login
          </Link>
        </>
      )}

      {!loading && success && (
        <>
          <h2 className="text-2xl font-semibold mb-4 text-success">Email Verified!</h2>
          <p className="text-text-secondary">
            Your email has been verified. Redirecting to login...
          </p>
        </>
      )}

      {!loading && error && (
        <>
          <FormError message={error} className="mb-6" />
          <p className="text-text-secondary mb-6">
            <Link href="/login" className="text-brand-300 hover:text-brand-500 font-semibold">
              Return to login
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
