# Quick Start Guide

Get the Ad Dashboard backend up and running in minutes!

## Prerequisites

Make sure you have installed:
- Node.js 18+ (`node --version`)
- PostgreSQL 14+ (`psql --version`)
- Redis 6+ (`redis-cli --version`)

## Step-by-Step Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file:

```bash
cp .env.example .env
```

**Minimum required configuration** in `.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ad_dashboard
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key-change-this-in-production
REFRESH_TOKEN_SECRET=your-refresh-secret-change-this-in-production
```

### 3. Start Required Services

**PostgreSQL** (if not running):
```bash
# macOS with Homebrew
brew services start postgresql@14

# Linux
sudo systemctl start postgresql

# Or use Docker
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:14
```

**Redis** (if not running):
```bash
# macOS with Homebrew
brew services start redis

# Linux
sudo systemctl start redis

# Or use Docker
docker run -d -p 6379:6379 redis:7-alpine
```

### 4. Set Up Database

Create the database and run migrations:

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npm run migrate

# Seed with demo data
npm run seed
```

### 5. Start the Server

```bash
npm run dev
```

You should see:
```
Server running on port 3000 in development mode
API documentation available at http://localhost:3000/api-docs
```

## Test the API

### 1. Login with Demo Account

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@demo.com",
    "password": "Admin@123"
  }'
```

Copy the `accessToken` from the response.

### 2. Get Your Profile

```bash
curl http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 3. View API Documentation

Open your browser to:
```
http://localhost:3000/api-docs
```

## Demo Accounts

After running seed:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@demo.com | Admin@123 |
| Manager | manager@demo.com | Manager@123 |

## Common Issues

### Port 3000 already in use
```bash
# Change PORT in .env
PORT=3001
```

### Database connection error
```bash
# Check PostgreSQL is running
psql -U postgres -c "SELECT version();"

# Verify DATABASE_URL in .env is correct
```

### Redis connection error
```bash
# Check Redis is running
redis-cli ping
# Should return: PONG
```

### Prisma errors
```bash
# Regenerate Prisma client
npx prisma generate

# Reset database (WARNING: Deletes all data)
npx prisma migrate reset
```

## Docker Setup (Alternative)

Run everything with Docker Compose:

```bash
docker-compose up -d
```

This starts:
- PostgreSQL on port 5432
- Redis on port 6379
- API on port 3000

Run migrations:
```bash
docker-compose exec api npx prisma migrate deploy
docker-compose exec api npx prisma db seed
```

## Next Steps

1. ✅ **Explore the API** using Swagger docs at `/api-docs`
2. ✅ **Run tests** with `npm test`
3. ✅ **Configure platform integrations** (Google Ads, Facebook, etc.)
4. ✅ **Set up production environment** following the deployment guide
5. ✅ **Build your frontend** to consume this API

## Useful Commands

```bash
# Development
npm run dev              # Start with hot reload
npm run build            # Build for production
npm start                # Run production build

# Database
npm run migrate          # Run new migrations
npm run seed             # Seed demo data
npm run studio           # Open Prisma Studio (database GUI)

# Testing
npm test                 # Run all tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate coverage report

# Code Quality
npm run lint             # Check code quality
npm run format           # Format code
```

## Support

- 📖 **Full Documentation**: See `README.md`
- 🐛 **Issues**: Check logs in `logs/` directory
- 🔧 **Debugging**: Set `LOG_LEVEL=debug` in `.env`
- 📊 **Database GUI**: Run `npm run studio`

## Production Deployment

For production deployment, see:
- `README.md` - Full documentation
- `.env.production.example` - Production environment template
- `Dockerfile` - Container deployment
- `docker-compose.yml` - Full stack deployment

---

**Happy Coding! 🚀**

