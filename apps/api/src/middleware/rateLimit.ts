import rateLimit from 'express-rate-limit';

// Disabled rate limiters for development
const disabledLimiter = rateLimit({
  skip: () => true,
});

export const publicLimiter = disabledLimiter;
export const loginLimiter = disabledLimiter;
export const registerLimiter = disabledLimiter;
export const forgotPasswordLimiter = disabledLimiter;
export const refreshTokenLimiter = disabledLimiter;
