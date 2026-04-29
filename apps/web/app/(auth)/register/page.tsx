'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/lib/auth';
import Input from '@/components/Input';
import PasswordInput from '@/components/PasswordInput';
import Button from '@/components/Button';
import FormError from '@/components/FormError';
import { X } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [referredById, setReferredById] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const ref = searchParams.get('ref');
    if (ref) {
      setReferralCode(ref);
      setReferredById(ref);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!agreedToTerms) {
      setError('You must agree to the Terms and Conditions');
      return;
    }

    setLoading(true);

    try {
      await register(email, fullName, password, referralCode, referredById ? BigInt(referredById) : BigInt(1));
      router.push('/verify-email?registered=true');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.response?.data?.error || 'Registration failed. Please try again.';

      if (err.response?.data?.code === 'REFERRER_NOT_FOUND') {
        setError(`No se encontró el usuario referido con ID ${referredById}`);
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Terms and Conditions Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-lg border border-surface-accent max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-bg-elevated border-b border-surface-accent p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-text-primary">Terms and Conditions</h2>
              <button
                onClick={() => setShowTermsModal(false)}
                className="text-text-secondary hover:text-text-primary transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-text-secondary text-sm leading-relaxed">
              <h3 className="text-xl font-semibold text-text-primary">1. Acceptance of Terms</h3>
              <p>
                By creating an account and using Money4Apps, you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, please do not use our platform.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">2. User Eligibility</h3>
              <p>
                You must be at least 18 years old to use Money4Apps. By registering, you represent and warrant that you are at least 18 years of age and have the legal capacity to enter into this agreement.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">3. Account Responsibility</h3>
              <p>
                You are responsible for maintaining the confidentiality of your account credentials. You agree to accept responsibility for all activities that occur under your account. You must immediately notify us of any unauthorized use of your account.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">4. Points System</h3>
              <p>
                Points earned through Money4Apps are digital rewards with no monetary value outside the platform. Points cannot be transferred to other users or converted to cash without our explicit authorization. We reserve the right to modify point values and redemption options at any time.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">5. Prohibited Conduct</h3>
              <p>
                You agree not to: (a) violate any applicable laws or regulations; (b) engage in fraudulent or deceptive practices; (c) attempt to manipulate the points system; (d) use automated tools to artificially inflate points; (e) share your account with others; (f) harass or abuse other users.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">6. Withdrawal and Payouts</h3>
              <p>
                Withdrawal requests are subject to verification and approval. We reserve the right to decline withdrawals if we detect fraudulent activity. Withdrawal processing times may vary depending on the payment method selected.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">7. Limitation of Liability</h3>
              <p>
                Money4Apps is provided on an "as is" basis. We are not liable for any indirect, incidental, or consequential damages resulting from your use of the platform. Our total liability shall not exceed the amount you have withdrawn from the platform.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">8. Termination</h3>
              <p>
                We reserve the right to suspend or terminate your account at any time if we determine you have violated these terms or engaged in prohibited conduct. Upon termination, any remaining points may be forfeited.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">9. Changes to Terms</h3>
              <p>
                We may update these Terms and Conditions at any time. Continued use of the platform after changes constitutes your acceptance of the new terms. We will notify users of material changes via email.
              </p>

              <h3 className="text-xl font-semibold text-text-primary">10. Contact Us</h3>
              <p>
                If you have questions about these Terms and Conditions, please contact our support team at support@money4apps.com.
              </p>
            </div>

            <div className="sticky bottom-0 bg-bg-elevated border-t border-surface-accent p-6">
              <Button
                variant="primary"
                onClick={() => setShowTermsModal(false)}
                className="w-full"
              >
                I Understand
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-bg-elevated rounded-lg shadow-lg p-8 border border-surface-accent">
        <div className="flex justify-center mb-8">
          <Image src="/logo.svg" alt="Money4Apps" width={200} height={40} priority style={{ width: 'auto', height: 'auto' }} />
        </div>

      <h2 className="text-2xl font-semibold mb-2 text-text-primary">Create Account</h2>
      <p className="text-text-secondary mb-6">Start earning points today</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          type="text"
          placeholder="John Doe"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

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
          showStrength={true}
          showPassword={showPassword}
          onShowPasswordChange={setShowPassword}
          required
        />

        <PasswordInput
          label="Confirm Password"
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          showPassword={showPassword}
          onShowPasswordChange={setShowPassword}
          required
        />

        <Input
          label="Referred By User ID (Optional)"
          type="number"
          placeholder="Enter the user ID that referred you"
          value={referredById}
          onChange={(e) => setReferredById(e.target.value)}
        />

        <div className="flex items-start gap-2 py-2">
          <input
            type="checkbox"
            id="terms"
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
            className="mt-1 rounded"
            required
          />
          <label htmlFor="terms" className="text-sm text-text-secondary">
            I agree to the{' '}
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="text-brand-300 hover:text-brand-500 cursor-pointer"
            >
              Terms and Conditions
            </button>
          </label>
        </div>

        <FormError message={error} className="mb-4" />

        <Button type="submit" variant="primary" size="md" loading={loading} className="w-full">
          Create Account
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-text-secondary">
          Already have an account?{' '}
          <Link href="/login" className="text-brand-300 hover:text-brand-500 font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
    </>
  );
}
