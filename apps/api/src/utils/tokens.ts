import crypto from 'crypto';

// Generate verification/reset token (for emails)
export function generateVerificationToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Generate 6-digit reset code
export function generateResetCode(): string {
  return crypto.randomInt(100000, 999999).toString();
}

// Generate nonce for Play Integrity / App Attest
export function generateNonce(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Generate API key for apps
export function generateApiKey(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Validate email format
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 190;
}
