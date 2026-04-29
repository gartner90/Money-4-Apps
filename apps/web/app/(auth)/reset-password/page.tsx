'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axiosInstance from '@/lib/axios';
import Input from '@/components/Input';
import PasswordInput from '@/components/PasswordInput';
import Button from '@/components/Button';
import FormError from '@/components/FormError';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await axiosInstance.post('/api/v1/auth/reset-password', {
        email,
        code,
        password,
      });

      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="bg-bg-elevated rounded-lg shadow-lg p-8 border border-surface-accent text-center">
        <h2 className="text-2xl font-semibold mb-4 text-success">Password Reset Successful</h2>
        <p className="text-text-secondary">Redirecting to login...</p>
      </div>
    );
  }

  return (
    <div className="bg-bg-elevated rounded-lg shadow-lg p-8 border border-surface-accent">
      <h2 className="text-2xl font-semibold mb-2 text-text-primary">Reset Password</h2>
      <p className="text-text-secondary mb-6">Enter the code from your email and your new password</p>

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

        <Input
          label="Reset Code"
          type="text"
          placeholder="000000"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          required
        />

        <PasswordInput
          label="New Password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          showStrength={true}
          required
        />

        <Input
          label="Confirm Password"
          type="password"
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        <Button type="submit" variant="primary" size="md" loading={loading} className="w-full">
          Reset Password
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
