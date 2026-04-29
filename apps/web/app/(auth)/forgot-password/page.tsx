'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axiosInstance from '@/lib/axios';
import Input from '@/components/Input';
import Button from '@/components/Button';
import FormError from '@/components/FormError';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await axiosInstance.post('/api/v1/auth/forgot-password', { email });
      setSubmitted(true);
      setTimeout(() => {
        router.push('/reset-password');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send reset code');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-bg-elevated rounded-lg shadow-lg p-8 border border-surface-accent text-center">
        <h2 className="text-2xl font-semibold mb-4 text-text-primary">Check your email</h2>
        <p className="text-text-secondary mb-4">
          A password reset code has been sent to <strong>{email}</strong>
        </p>
        <p className="text-text-muted">Redirecting to reset password page...</p>
      </div>
    );
  }

  return (
    <div className="bg-bg-elevated rounded-lg shadow-lg p-8 border border-surface-accent">
      <h2 className="text-2xl font-semibold mb-2 text-text-primary">Reset Password</h2>
      <p className="text-text-secondary mb-6">
        Enter your email and we'll send you a code to reset your password
      </p>

      <FormError message={error} className="mb-6" />

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Button type="submit" variant="primary" size="md" loading={loading} className="w-full">
          Send Reset Code
        </Button>
      </form>

      <div className="mt-6 text-center">
        <Link href="/login" className="text-text-secondary hover:text-text-primary">
          Back to login
        </Link>
      </div>
    </div>
  );
}
