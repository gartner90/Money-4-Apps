'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/lib/auth';
import Input from '@/components/Input';
import PasswordInput from '@/components/PasswordInput';
import Button from '@/components/Button';
import FormError from '@/components/FormError';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-bg-elevated rounded-lg shadow-lg p-8 border border-surface-accent">
      <div className="flex justify-center mb-8">
        <Image src="/logo.svg" alt="Money4Apps" width={200} height={40} priority style={{ width: 'auto', height: 'auto' }} />
      </div>

      <h2 className="text-2xl font-semibold mb-2 text-text-primary">Welcome Back</h2>
      <p className="text-text-secondary mb-6">Sign in to your account</p>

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

        <PasswordInput
          label="Password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit" variant="primary" size="md" loading={loading} className="w-full">
          Sign In
        </Button>
      </form>

      <div className="mt-6 text-center space-y-2">
        <p className="text-text-secondary">
          Don't have an account?{' '}
          <Link href="/register" className="text-brand-300 hover:text-brand-500 font-semibold">
            Sign up
          </Link>
        </p>
        <p className="text-text-secondary">
          <Link href="/forgot-password" className="text-teal-300 hover:text-teal-500">
            Forgot password?
          </Link>
        </p>
      </div>
    </div>
  );
}
