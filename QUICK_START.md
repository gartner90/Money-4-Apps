# Quick Start Guide

## 1️⃣ Install and Setup (5 minutes)

```bash
# Install dependencies
pnpm install

# Setup environment
# Backend already has .env.local, check it's correct
cat apps/api/.env.local

# Frontend already has .env.local
cat apps/web/.env.local
```

## 2️⃣ Database Setup (3 minutes)

```bash
cd apps/api

# Create tables and seed test data
pnpm db:push
pnpm seed

# You should see:
# ✅ Admin user created: admin@localhost
# ✅ Test user created: test@localhost
```

## 3️⃣ Start Servers (1 minute)

From root directory:

```bash
pnpm dev
```

You should see:
```
🚀 API server running on http://localhost:4000
▲ Next.js 14.x.x
- ready started server on http://localhost:3000
```

## 4️⃣ Test Login (2 minutes)

Open http://localhost:3000/login in your browser

**Test Credentials:**
- Email: `test@localhost`
- Password: `Test@123456`

You should:
1. ✅ Log in successfully
2. ✅ See dashboard with your name
3. ✅ Have tokens in localStorage (F12 → Application → Local Storage)

---

## 🎯 What's Implemented

### Backend (Express + Prisma)
- ✅ User registration with password validation
- ✅ Login with JWT tokens (15min access + 30d refresh)
- ✅ Email verification (optional in dev)
- ✅ Password reset with 6-digit code
- ✅ Token refresh endpoint
- ✅ Rate limiting on all auth endpoints
- ✅ Database migrations

### Frontend (Next.js + Tailwind)
- ✅ Responsive auth pages (login, register, forgot password, reset password)
- ✅ Password strength indicator
- ✅ Form validation with error messages
- ✅ Auth context + custom hook
- ✅ Automatic token refresh
- ✅ Protected routes (dashboard)
- ✅ Custom color scheme (dark green/teal)

---

## 📁 Project Structure

```
apps/
├── api/                    # Backend API
│   ├── src/index.ts       # Express server entry
│   ├── src/services/      # Business logic
│   ├── src/controllers/   # Route handlers
│   ├── src/middleware/    # Auth, rate limit, error handling
│   └── prisma/            # Database schema
└── web/                    # Frontend
    ├── app/(auth)/        # Login, register, etc
    ├── app/dashboard/     # Protected routes
    ├── lib/auth.tsx       # Auth context + hook
    └── components/        # Reusable UI components
```

---

## 🔄 Authentication Flow

### Registration
```
Register Page → Email validation → Password strength check → Create user → Verify email (optional) → Can login
```

### Login
```
Login Page → Validate credentials → Generate tokens → Store in localStorage → Redirect to dashboard
```

### Password Reset
```
Forgot Password → Send 6-digit code → Reset Password page → Update password → Can login with new password
```

---

## 🛠️ Useful Commands

```bash
# Start everything
pnpm dev

# Run only backend
cd apps/api && pnpm dev

# Run only frontend
cd apps/web && pnpm dev

# View/manage database (Prisma Studio)
cd apps/api && pnpm db:studio

# Re-seed database
cd apps/api && pnpm seed

# Check types
pnpm type-check

# View logs with full debug info
DEBUG=*:* pnpm dev
```

---

## 📋 Environment Variables

### Backend (`apps/api/.env.local`)
Key variables:
```
DATABASE_URL          # MySQL connection
JWT_ACCESS_SECRET     # Token signing
SMTP_*               # Email config (optional in dev)
EMAIL_VERIFICATION_REQUIRED=false  # Skip email in dev
API_PORT=4000
```

### Frontend (`apps/web/.env.local`)
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
```

---

## 🧪 Testing

See **TESTING.md** for comprehensive test scenarios:
- Login/Register flows
- Rate limiting
- Token refresh
- Protected routes
- Error handling

Quick test:
```bash
# 1. Open http://localhost:3000/login
# 2. Enter: test@localhost / Test@123456
# 3. Click Sign In
# 4. Should see dashboard
```

---

## 🚀 Next Steps

The authentication foundation is ready. You can now:

1. **Add Dashboard Features**
   - Points overview
   - Daily streak tracker
   - Transaction history

2. **Add Points System**
   - POST /api/v1/points (for apps)
   - Daily streak calculation
   - Weekly settlement

3. **Add Withdrawal System**
   - Withdrawal requests
   - Payment methods
   - Admin approval

4. **Add Admin Features**
   - User management
   - Settings panel
   - Analytics

---

## 💡 Tips

- Emails in dev are logged to console (check terminal)
- Admins can access more endpoints (add to routes with `adminMiddleware`)
- Rate limits reset when server restarts
- Database can be inspected with `pnpm db:studio`
- Change colors in `apps/web/tailwind.config.js`

---

## ❓ Troubleshooting

**Q: "Cannot connect to database"**
A: Make sure MySQL is running and DATABASE_URL is correct

**Q: "Tokens not saved"**
A: Check localStorage is enabled (F12 → Application → Local Storage)

**Q: "CORS error"**
A: Backend CORS is configured for localhost:3000. Check in `apps/api/src/index.ts`

**Q: "Rate limit error after login"**
A: Wait 15 minutes or restart server

---

For detailed information, see:
- **README.md** - Full project documentation
- **TESTING.md** - Comprehensive test scenarios
- **Plan file** - Implementation design
