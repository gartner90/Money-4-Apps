# Money4Apps

Platform for users to earn points in external apps and redeem them for real money, with a two-level affiliate system.

## Prerequisites

- Node.js 18+
- pnpm
- MySQL 8.0+

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Setup environment variables

```bash
# Copy environment templates
cp .env.example .env.local

# For backend
cd apps/api
cp .env.example .env.local

# For frontend
cd apps/web
cp .env.local apps/web/.env.local
```

### 3. Database setup

Make sure MySQL is running. Then create the database and run migrations:

```bash
# Navigate to api directory
cd apps/api

# Create database and run migrations
pnpm db:push

# Seed with test data
pnpm seed
```

This creates:
- Admin user: `admin@localhost` / `Admin@123456`
- Test user: `test@localhost` / `Test@123456`

### 4. Start development servers

From the root directory:

```bash
pnpm dev
```

This will start:
- **Backend API**: http://localhost:4000
- **Frontend**: http://localhost:3000

## Project Structure

```
apps/
├── api/                 # Express backend
│   ├── src/
│   │   ├── config.ts
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── index.ts
│   └── prisma/
│       ├── schema.prisma
│       └── seed.ts
└── web/                 # Next.js frontend
    ├── app/
    ├── components/
    ├── lib/
    └── public/
```

## API Endpoints

### Authentication

- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `GET /api/v1/auth/verify-email?token=...` - Verify email
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/forgot-password` - Request password reset code
- `POST /api/v1/auth/reset-password` - Reset password with code
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/me` - Get current user (requires auth)

## Development Tips

### Debugging

Enable debug logs:

```bash
# Backend
DEBUG=*:* pnpm dev

# Frontend
NEXT_DEBUG=* pnpm dev
```

### Email in Development

In development mode (`EMAIL_VERIFICATION_REQUIRED=false`), emails are logged to console. To test with real SMTP:

1. Use Mailtrap or similar service
2. Update SMTP config in `.env.local`
3. Set `EMAIL_VERIFICATION_REQUIRED=true`

### Database

To access database UI:

```bash
cd apps/api
pnpm db:studio
```

## Deployment

- Backend: Deploy `apps/api` to a Node.js hosting (Heroku, Railway, etc.)
- Frontend: Deploy `apps/web` to Vercel or similar
- Database: Use managed MySQL service (AWS RDS, DigitalOcean, etc.)

## License

UNLICENSED
