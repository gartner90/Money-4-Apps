# Testing Guide - Authentication Flow

This guide walks you through testing the complete authentication flow.

## Prerequisites

- Both backend (http://localhost:4000) and frontend (http://localhost:3000) servers running
- MySQL database initialized with seed data
- Email verification disabled in development (default)

## Test Credentials

Created by seed:

```
Admin:
  Email: admin@localhost
  Password: Admin@123456

Test User:
  Email: test@localhost
  Password: Test@123456
```

## Test Scenarios

### 1. Login with Valid Credentials ✅

**Steps:**
1. Navigate to http://localhost:3000/login
2. Enter email: `test@localhost`
3. Enter password: `Test@123456`
4. Click "Sign In"

**Expected Result:**
- Tokens stored in localStorage
- Redirected to /dashboard
- User info displayed (fullName: "Test User")
- Logout button visible

**Files involved:**
- `apps/web/app/(auth)/login/page.tsx`
- `apps/api/src/services/authService.ts` → `login()`
- `apps/web/lib/auth.tsx` → `useAuth()`

---

### 2. Login with Invalid Credentials ❌

**Steps:**
1. Navigate to http://localhost:3000/login
2. Enter email: `test@localhost`
3. Enter password: `wrongpassword`
4. Click "Sign In"

**Expected Result:**
- Error message: "Invalid credentials"
- Not redirected
- No tokens in localStorage

**Files involved:**
- `apps/api/src/services/authService.ts` → password verification

---

### 3. Register New Account 📝

**Steps:**
1. Navigate to http://localhost:3000/register
2. Fill form:
   - Full Name: `John Doe`
   - Email: `john@example.com`
   - Password: `SecurePass@123` (watch strength indicator)
   - Confirm Password: `SecurePass@123`
   - Check "I agree to Terms"
3. Click "Create Account"

**Expected Result:**
- Redirected to /verify-email page
- Message: "Check Your Email"
- User created in database (check with Prisma Studio)
- Email logged to console (dev mode): `[Email Sent] { to: 'john@example.com', subject: 'Verify your Money4Apps email' }`

**Database Check:**
```bash
cd apps/api
pnpm db:studio
# Check users table - should see john@example.com with status='active' (since EMAIL_VERIFICATION_REQUIRED=false)
```

---

### 4. Register with Weak Password ❌

**Steps:**
1. Navigate to http://localhost:3000/register
2. Try password: `password` (too weak)

**Expected Result:**
- Error: "Password must be at least 8 characters long"
- Form not submitted

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (!@#$%^&*)

---

### 5. Register with Existing Email ❌

**Steps:**
1. Navigate to http://localhost:3000/register
2. Use email: `test@localhost` (already exists)
3. Fill rest of form
4. Submit

**Expected Result:**
- Error: "Email already registered"
- User not created

---

### 6. Forgot Password Flow 🔐

**Steps:**
1. Navigate to http://localhost:3000/forgot-password
2. Enter email: `test@localhost`
3. Click "Send Reset Code"
4. Check console for reset code (will see: `[Email Sent] { to: 'test@localhost', subject: '...' }`)

**Expected Result:**
- Message: "Password reset code sent to your email"
- Redirected to /reset-password
- In console, check the backend logs for the reset code that was sent

---

### 7. Reset Password with Code

**Steps:**
1. From forgot password, get the 6-digit code from console/email logs
2. Navigate to http://localhost:3000/reset-password
3. Fill form:
   - Email: `test@localhost`
   - Reset Code: `<6-digit-code>`
   - New Password: `NewPass@123`
   - Confirm: `NewPass@123`
4. Click "Reset Password"

**Expected Result:**
- Success message: "Password Reset Successful"
- Redirected to login
- Can login with new password: `test@localhost` / `NewPass@123`

---

### 8. Rate Limiting - Login Attempts

**Steps:**
1. Go to http://localhost:3000/login
2. Enter `test@localhost` and wrong password 5 times
3. Try 6th attempt

**Expected Result:**
- After 5 failed attempts: "Too many login attempts..."
- Must wait 15 minutes or restart server

**Code:**
- `apps/api/src/middleware/rateLimit.ts` → `loginLimiter`

---

### 9. Rate Limiting - Registration

**Steps:**
1. Try to register 5 times from same IP
2. 6th attempt

**Expected Result:**
- Error: "Too many registrations from this IP"

---

### 10. Token Refresh (Automatic)

**Steps:**
1. Login successfully (access token expires in 15 min)
2. Wait for access token to expire (or manually set shorter expiry in config)
3. Make authenticated request (GET /api/v1/auth/me)

**Expected Result:**
- Frontend intercepts 401
- Automatically calls POST /api/v1/auth/refresh
- New access token obtained
- Original request retried with new token
- User stays logged in

**Code:**
- `apps/web/lib/axios.ts` → response interceptor

---

### 11. Protected Routes

**Steps:**
1. Logout (or open browser with no tokens)
2. Try to navigate to http://localhost:3000/dashboard

**Expected Result:**
- Automatically redirected to /login
- Cannot access protected pages without auth

**Code:**
- `apps/web/app/dashboard/layout.tsx` → auth check

---

### 12. User Profile Info

**Steps:**
1. Login as `test@localhost`
2. Tokens saved in localStorage:
   ```javascript
   // Open browser console (F12)
   localStorage.getItem('accessToken')  // Should return JWT
   localStorage.getItem('refreshToken') // Should return JWT
   ```
3. Check `/me` endpoint:
   ```bash
   curl -H "Authorization: Bearer <token>" http://localhost:4000/api/v1/auth/me
   ```

**Expected Result:**
```json
{
  "id": 2,
  "email": "test@localhost",
  "fullName": "Test User",
  "isAdmin": false,
  "createdAt": "2024-..."
}
```

---

## Database Inspection

### Using Prisma Studio

```bash
cd apps/api
pnpm db:studio
```

Check tables:
- `User` - registered users
- `LoginAttempt` - login history
- `EmailVerification` - email tokens
- `PasswordReset` - reset code tokens

---

## Email Testing

In development mode, emails are logged to console. Example:

```
[Email Sent] { to: 'john@example.com', subject: 'Verify your Money4Apps email' }
```

To see email content, add logging in `apps/api/src/services/emailService.ts`

---

## Troubleshooting

### "Cannot POST /api/v1/auth/login"
- Check backend is running on port 4000
- Verify `API_BASE_URL` in frontend .env.local

### "Invalid email format"
- Email validation happens server-side with regex
- Must be valid email format

### "Database connection error"
- Check MySQL is running
- Verify `DATABASE_URL` in backend .env.local
- Run migrations: `cd apps/api && pnpm db:push`

### "Too many requests"
- Rate limiting is active
- Reset by restarting server or waiting for window to expire

### Tokens not persisting
- Check localStorage is enabled in browser
- Dev tools → Application tab → Local Storage

---

## Next Steps

Once authentication is working:
1. ✅ Login/Register flows complete
2. Next: Implement dashboard KPIs and point tracking
3. Then: Implement withdrawal system
4. Then: Implement apps and points endpoints
