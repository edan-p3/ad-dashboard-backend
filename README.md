# Ad Dashboard Backend API

A robust, scalable backend API system for an advertising dashboard application that aggregates data from multiple ad platforms, provides real-time analytics, manages campaigns, and delivers comprehensive reporting capabilities.

## Features

- 🔐 **Authentication & Authorization**: JWT-based auth with role-based access control
- 📊 **Campaign Management**: Complete CRUD operations for ad campaigns
- 📈 **Analytics**: Real-time metrics, trends, and performance analysis
- 💰 **Budget Management**: Budget tracking, forecasting, and alerts
- 🔗 **Platform Integrations**: Google Ads, Facebook/Instagram, LinkedIn, TikTok
- 📋 **Reporting**: Custom reports with scheduled generation and exports
- 🔔 **Notifications**: Real-time alerts and notification preferences
- ⚡ **Background Jobs**: Queued processing for syncs and aggregations
- 🚀 **Caching**: Redis-based caching for optimal performance
- 📝 **API Documentation**: Interactive Swagger/OpenAPI documentation

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL 14+ with Prisma ORM
- **Cache**: Redis
- **Queue**: Bull/BullMQ
- **Authentication**: JWT tokens, bcrypt
- **Validation**: Zod
- **Testing**: Jest + Supertest
- **Documentation**: Swagger/OpenAPI

## Prerequisites

- Node.js >= 18.0.0
- PostgreSQL >= 14
- Redis >= 6
- npm >= 9.0.0

## Installation

1. **Clone the repository**

```bash
git clone <repository-url>
cd ad-dashboard/backend
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up environment variables**

```bash
cp .env.example .env
```

Edit `.env` and configure your environment variables:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/ad_dashboard
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key-here
REFRESH_TOKEN_SECRET=your-refresh-secret-here
```

4. **Run database migrations**

```bash
npm run migrate
```

5. **Seed the database (optional)**

```bash
npm run seed
```

This creates demo users:
- Admin: `admin@demo.com` / `Admin@123`
- Manager: `manager@demo.com` / `Manager@123`

## Development

Start the development server with hot reload:

```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:3000/api-docs`

## Scripts

```bash
npm run dev           # Start development server with hot reload
npm run build         # Build for production
npm start             # Start production server
npm test              # Run tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Generate test coverage report
npm run migrate       # Run database migrations
npm run seed          # Seed database with sample data
npm run studio        # Open Prisma Studio (database GUI)
npm run lint          # Run ESLint
npm run format        # Format code with Prettier
```

## Project Structure

```
backend/
├── src/
│   ├── config/           # Configuration files
│   │   ├── index.ts      # Main config
│   │   ├── database.ts   # Prisma setup
│   │   └── redis.ts      # Redis setup
│   ├── controllers/      # Request handlers
│   ├── services/         # Business logic
│   ├── routes/           # API routes
│   ├── middleware/       # Express middleware
│   ├── validators/       # Request validation schemas
│   ├── utils/            # Helper functions
│   ├── integrations/     # Platform API integrations
│   ├── jobs/             # Background job definitions
│   │   ├── queue.ts      # Queue setup
│   │   ├── workers.ts    # Job processors
│   │   └── scheduler.ts  # Cron jobs
│   └── app.ts            # Application entry point
├── prisma/
│   ├── schema.prisma     # Database schema
│   ├── migrations/       # Database migrations
│   └── seed.ts           # Seed data
├── tests/                # Test files
├── .env.example          # Environment variables template
├── package.json
├── tsconfig.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/refresh` - Refresh access token
- `GET /api/v1/auth/me` - Get current user profile
- `PATCH /api/v1/auth/me` - Update profile

### Campaigns
- `GET /api/v1/campaigns` - List campaigns
- `POST /api/v1/campaigns` - Create campaign
- `GET /api/v1/campaigns/:id` - Get campaign
- `PATCH /api/v1/campaigns/:id` - Update campaign
- `DELETE /api/v1/campaigns/:id` - Delete campaign
- `POST /api/v1/campaigns/:id/pause` - Pause campaign
- `POST /api/v1/campaigns/:id/resume` - Resume campaign
- `GET /api/v1/campaigns/:id/metrics` - Get campaign metrics
- `GET /api/v1/campaigns/:id/budget-pacing` - Get budget pacing

### Analytics
- `GET /api/v1/analytics/overview` - Get analytics overview
- `GET /api/v1/analytics/metrics` - Get detailed metrics
- `GET /api/v1/analytics/trends` - Get metric trends
- `GET /api/v1/analytics/comparison` - Get comparison analysis
- `GET /api/v1/analytics/time-series` - Get time series data

### Health Check
- `GET /api/v1/health` - Health check endpoint

## Database Schema

The application uses Prisma ORM with PostgreSQL. Key entities:

- **Organizations**: Multi-tenant organization structure
- **Users**: User accounts with role-based access
- **Campaigns**: Ad campaigns from various platforms
- **CampaignMetrics**: Time-series performance metrics
- **PlatformConnections**: OAuth connections to ad platforms
- **BudgetAllocations**: Budget management
- **BudgetAlerts**: Budget threshold alerts
- **SavedReports**: Custom report configurations
- **Notifications**: User notifications

## Background Jobs

The system uses Bull queues for background processing:

- **Platform Sync**: Syncs data from ad platforms (every 2 hours)
- **Metric Aggregation**: Aggregates metrics (daily at 2 AM)
- **Budget Alerts**: Checks budget thresholds (every 30 minutes)
- **Report Generation**: Generates scheduled reports
- **Email Delivery**: Sends email notifications

## Security Features

- JWT-based authentication with short-lived access tokens
- Bcrypt password hashing (cost factor: 12)
- Role-based access control (RBAC)
- Rate limiting on all endpoints
- Encrypted storage of platform API tokens
- CORS protection
- Helmet security headers
- Input validation with Zod
- SQL injection prevention via Prisma ORM

## Testing

Run the test suite:

```bash
npm test
```

Generate coverage report:

```bash
npm run test:coverage
```

Tests cover:
- Authentication flows
- Campaign CRUD operations
- Analytics calculations
- Authorization rules
- Input validation

## Deployment

### Production Build

```bash
npm run build
npm start
```

### Environment Variables

Ensure all production environment variables are set:
- Use strong JWT secrets
- Configure proper database connections
- Set up Redis for production
- Configure SMTP for emails
- Set platform API credentials

### Health Checks

Monitor the health endpoint:
- GET `/api/v1/health`

Returns:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-14T12:00:00.000Z",
  "uptime": 12345
}
```

## Platform Integration

### Supported Platforms

1. **Google Ads**: Full integration with Google Ads API
2. **Facebook/Instagram**: Meta Marketing API
3. **LinkedIn Ads**: LinkedIn Marketing API
4. **TikTok Ads**: TikTok Marketing API (framework ready)

### Adding New Platforms

1. Create adapter in `src/integrations/[platform].adapter.ts`
2. Extend `BasePlatformAdapter`
3. Implement required methods
4. Update `PlatformAdapterFactory`
5. Add platform type to Prisma schema

## Monitoring

The application includes:
- Structured logging with Winston
- Request/response logging
- Error tracking
- Performance metrics
- Job queue monitoring

Log files:
- `logs/error.log` - Error logs
- `logs/combined.log` - All logs

## Performance Optimization

- Redis caching for frequently accessed data
- Database query optimization with proper indexes
- Connection pooling
- Background job processing
- Pagination for large datasets
- Rate limiting to prevent abuse

## Contributing

1. Follow TypeScript best practices
2. Write tests for new features
3. Update API documentation
4. Follow existing code structure
5. Run linter before committing: `npm run lint`
6. Format code: `npm run format`

## Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL is running
psql -U postgres

# Reset migrations
npm run migrate:reset
```

### Redis Connection Issues
```bash
# Check Redis is running
redis-cli ping

# Should return PONG
```

### Port Already in Use
```bash
# Change PORT in .env file
PORT=3001
```

## License

MIT

## Support

For issues and questions:
- Create an issue in the repository
- Check API documentation at `/api-docs`
- Review logs in `logs/` directory

