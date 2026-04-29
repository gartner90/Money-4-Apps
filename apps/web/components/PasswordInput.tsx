'use client';

import { forwardRef, InputHTMLAttributes, useState } from 'react';
import clsx from 'clsx';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  showStrength?: boolean;
  showPassword?: boolean;
  onShowPasswordChange?: (show: boolean) => void;
}

function calculatePasswordStrength(password: string): { score: number; label: string } {
  let score = 0;

  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[!@#$%^&*.]/.test(password)) score += 1;

  const labels = ['Weak', 'Fair', 'Good', 'Strong', 'Very Strong', 'Excellent'];
  return {
    score: Math.min(score, 5),
    label: labels[Math.min(score, 5)],
  };
}

const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, error, label, showStrength = false, value, showPassword: externalShowPassword, onShowPasswordChange, ...props }, ref) => {
    const [internalShowPassword, setInternalShowPassword] = useState(false);
    const showPassword = externalShowPassword !== undefined ? externalShowPassword : internalShowPassword;

    const handleTogglePassword = () => {
      const newValue = !showPassword;
      if (externalShowPassword === undefined) {
        setInternalShowPassword(newValue);
      }
      onShowPasswordChange?.(newValue);
    };

    const strength = showStrength && value ? calculatePasswordStrength(String(value)) : null;

    const strengthColors = ['bg-danger', 'bg-warning', 'bg-yellow-500', 'bg-brand-500', 'bg-success'];

    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-text-secondary mb-2">
            {label}
          </label>
        )}

        <div className="relative">
          <input
            ref={ref}
            type={showPassword ? 'text' : 'password'}
            value={value}
            className={clsx(
              'w-full px-4 py-2 pr-10 bg-bg-overlay text-text-primary placeholder-text-muted',
              'border border-surface-accent rounded focus:outline-none focus:ring-2 focus:ring-brand-500',
              'transition-colors',
              error && 'border-danger focus:ring-danger',
              className
            )}
            {...props}
          />

          <button
            type="button"
            onClick={handleTogglePassword}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {showStrength && strength && (
          <div className="mt-2">
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className={clsx(
                    'h-1 flex-1 rounded',
                    i < strength.score ? strengthColors[strength.score - 1] : 'bg-surface-accent'
                  )}
                />
              ))}
            </div>
            <p className="text-xs text-text-muted mt-1">{strength.label}</p>
          </div>
        )}

        {error && <p className="mt-1 text-sm text-danger">{error}</p>}
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';

export default PasswordInput;
