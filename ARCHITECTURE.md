# Architecture Documentation

## System Overview

The Ad Dashboard Backend is a RESTful API built with a layered architecture pattern, designed for scalability, maintainability, and high performance.

```
┌─────────────────┐
│   Client Apps   │
│  (Web/Mobile)   │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│         API Gateway / Load Balancer      │
└────────────────┬────────────────────────┘
                 │
         ┌───────┴──────┐
         ▼              ▼
┌──────────────┐ ┌──────────────┐
│  API Server  │ │  API Server  │  (Horizontally Scalable)
│   (Express)  │ │   (Express)  │
└──────┬───────┘ └──────┬───────┘
       │                │
       └────────┬───────┘
                │
        ┌───────┼───────┐
        ▼       ▼       ▼
    ┌─────┐ ┌─────┐ ┌──────┐
    │Redis│ │  DB  │ │Queue │
    │Cache│ │ PG   │ │Worker│
    └─────┘ └─────┘ └──────┘
```

## Layered Architecture

### 1. Presentation Layer (Routes & Controllers)

**Location**: `src/routes/`, `src/controllers/`

- Handles HTTP requests/responses
- Request validation using Zod schemas
- Authentication & authorization middleware
- Maps HTTP to service layer calls

**Example Flow**:
```
Request → Route → Middleware → Controller → Service → Response
```

### 2. Business Logic Layer (Services)

**Location**: `src/services/`

- Core business logic
- Data validation
- Complex calculations
- Orchestrates multiple data sources
- Platform integration logic

**Key Services**:
- `AuthService` - Authentication & user management
- `CampaignService` - Campaign operations
- `AnalyticsService` - Metrics & analytics
- `BudgetService` - Budget management
- `PlatformService` - Ad platform integrations
- `NotificationService` - User notifications
- `ReportService` - Report generation

### 3. Data Access Layer (Prisma ORM)

**Location**: `src/config/database.ts`, `prisma/schema.prisma`

- Database operations via Prisma
- Type-safe database queries
- Migrations management
- Connection pooling

### 4. Integration Layer

**Location**: `src/integrations/`

- External API integrations
- Platform-specific adapters
- Rate limiting & retry logic
- Data normalization

**Adapter Pattern**:
```typescript
BasePlatformAdapter
├── GoogleAdsAdapter
├── FacebookAdsAdapter
├── LinkedInAdsAdapter
└── TikTokAdsAdapter
```

### 5. Background Jobs Layer

**Location**: `src/jobs/`

- Asynchronous task processing
- Scheduled jobs (cron)
- Queue management with Bull

**Job Types**:
- Platform data synchronization
- Metric aggregation
- Budget alert checks
- Report generation
- Email delivery

## Data Flow

### Typical Request Flow

```
1. Client Request
   ↓
2. Express Middleware Stack
   - Request ID generation
   - CORS handling
   - Rate limiting
   - Authentication
   - Request validation
   ↓
3. Route Handler
   ↓
4. Controller
   - Extract request data
   - Call service layer
   ↓
5. Service Layer
   - Business logic
   - Data validation
   - Cache check
   ↓
6. Data Layer (Prisma)
   - Database queries
   ↓
7. Response Formation
   - Format response
   - Cache result (if applicable)
   ↓
8. Client Response
```

### Background Job Flow

```
1. Job Trigger
   (Cron or API call)
   ↓
2. Add to Queue
   (Bull Queue)
   ↓
3. Worker Process
   - Fetch job data
   - Execute job logic
   - Handle retries
   ↓
4. Update Status
   - Success/Failure
   - Store results
   ↓
5. Notifications
   (If configured)
```

## Database Design

### Key Design Principles

1. **Multi-tenancy**: Organization-based data isolation
2. **Time-series Data**: Optimized for metrics storage
3. **Soft Deletes**: Campaigns can be archived
4. **Audit Trail**: Created/updated timestamps on all entities

### Core Tables

```
organizations
  ├── users (1:N)
  ├── platform_connections (1:N)
  ├── campaigns (1:N)
  │   └── campaign_metrics (1:N)
  ├── budget_allocations (1:N)
  ├── budget_alerts (1:N)
  └── saved_reports (1:N)
```

### Indexes

Strategic indexes on:
- Foreign keys
- Timestamp fields (for time-series queries)
- Frequently filtered fields (status, email, etc.)
- Composite indexes for common query patterns

## Caching Strategy

### Cache Layers

1. **Application Cache** (Redis)
   - User sessions (TTL: 7 days)
   - Dashboard KPIs (TTL: 5 minutes)
   - Campaign data (TTL: 15 minutes)
   - Analytics queries (TTL: 1 hour)

2. **Database Query Cache**
   - Prisma query result caching
   - Materialized views for complex aggregations

### Cache Invalidation

- Time-based expiration
- Event-based invalidation on updates
- Cache key patterns for bulk invalidation

## Security Architecture

### Authentication Flow

```
1. User Login
   ↓
2. Verify Credentials
   (bcrypt compare)
   ↓
3. Generate JWT Tokens
   - Access Token (15 min)
   - Refresh Token (7 days)
   ↓
4. Store Session
   (Redis + Database)
   ↓
5. Return Tokens
```

### Authorization

**Role-Based Access Control (RBAC)**:

```
ADMIN
  ├── Full system access
  └── Manage users & organization

MANAGER
  ├── Create/edit campaigns
  ├── View all analytics
  └── Invite users

ANALYST
  ├── View campaigns
  └── View analytics

VIEWER
  └── Read-only access
```

### Security Features

1. **Password Security**
   - Bcrypt hashing (cost: 12)
   - Strong password requirements
   - No plain text storage

2. **Token Security**
   - Short-lived access tokens
   - Refresh token rotation
   - Session invalidation on logout

3. **API Security**
   - Rate limiting per endpoint
   - CORS configuration
   - Helmet security headers
   - Input sanitization

4. **Data Security**
   - Encrypted platform tokens
   - Environment-based secrets
   - SQL injection prevention (Prisma)

## Scalability Considerations

### Horizontal Scaling

- Stateless API servers
- Shared Redis for session storage
- Load balancer distribution

### Database Scaling

- Read replicas for analytics
- Connection pooling
- Query optimization
- Partitioning for time-series data

### Background Job Scaling

- Multiple worker processes
- Queue prioritization
- Job concurrency limits
- Distributed job processing

### Performance Optimizations

1. **Caching**
   - Redis for hot data
   - Query result caching
   - Computed metrics caching

2. **Database**
   - Proper indexing
   - N+1 query prevention
   - Batch operations
   - Connection pooling

3. **API**
   - Response compression
   - Pagination for large datasets
   - Lazy loading
   - Rate limiting

## Monitoring & Observability

### Logging

**Structured Logging with Winston**:

```
ERROR - System errors, exceptions
WARN  - Platform sync failures, retries
INFO  - Request logs, auth events
DEBUG - Detailed operation logs (dev only)
```

### Metrics

- API response times (p50, p95, p99)
- Error rates by endpoint
- Platform sync success/failure rates
- Database query performance
- Cache hit/miss rates
- Job queue lengths

### Health Checks

```
GET /api/v1/health

Response:
{
  "status": "healthy",
  "timestamp": "...",
  "uptime": 12345,
  "services": {
    "database": "up",
    "redis": "up",
    "queue": "up"
  }
}
```

## Error Handling

### Error Hierarchy

```
AppError (Base)
├── ValidationError (400)
├── AuthenticationError (401)
├── AuthorizationError (403)
├── NotFoundError (404)
├── ConflictError (409)
├── RateLimitError (429)
└── PlatformAPIError (503)
```

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": {},
    "request_id": "uuid"
  }
}
```

## Testing Strategy

### Test Pyramid

```
        E2E
       /   \
    Integration
   /         \
  Unit Tests
```

**Coverage Goals**:
- Unit Tests: 70%+
- Integration Tests: Critical paths
- E2E Tests: Major user flows

### Test Types

1. **Unit Tests**
   - Service layer logic
   - Utility functions
   - Metric calculations

2. **Integration Tests**
   - API endpoints
   - Database operations
   - Authentication flows

3. **E2E Tests** (Future)
   - Complete user workflows
   - Platform integration mocks

## Deployment Architecture

### Development
```
Local Machine
├── Node.js API
├── PostgreSQL (local)
└── Redis (local)
```

### Production
```
Load Balancer
├── API Server 1 (Docker)
├── API Server 2 (Docker)
└── API Server N (Docker)
     ↓
Managed Services
├── PostgreSQL (RDS/Cloud SQL)
├── Redis (ElastiCache/Cloud Memory)
└── Job Workers (Separate containers)
```

### CI/CD Pipeline

```
1. Code Push
   ↓
2. Run Tests
   ↓
3. Lint & Format Check
   ↓
4. Build Docker Image
   ↓
5. Push to Registry
   ↓
6. Deploy to Staging
   ↓
7. Automated Tests
   ↓
8. Manual Approval
   ↓
9. Deploy to Production
```

## Future Enhancements

1. **WebSocket Support**: Real-time updates
2. **GraphQL API**: Alternative to REST
3. **Multi-region Deployment**: Global distribution
4. **Advanced Analytics**: ML-powered insights
5. **Audit Logging**: Complete activity trail
6. **API Versioning**: v2 endpoint support

## Best Practices

### Code Organization
- Follow SOLID principles
- DRY (Don't Repeat Yourself)
- Separation of concerns
- Dependency injection

### Database
- Use transactions for related operations
- Avoid N+1 queries
- Index frequently queried fields
- Regular vacuum and analyze

### Security
- Never commit secrets
- Use environment variables
- Implement principle of least privilege
- Regular security audits

### Performance
- Cache aggressively
- Optimize database queries
- Use pagination
- Implement rate limiting

---

**For implementation details, see the code in `src/` directory.**

