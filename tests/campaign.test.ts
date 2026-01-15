import request from 'supertest';
import app from '../src/app';
import prisma from '../src/config/database';

describe('Campaign Endpoints', () => {
  let accessToken: string;
  let organizationId: string;

  beforeAll(async () => {
    await prisma.$connect();

    // Login to get token
    const response = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@demo.com',
      password: 'Admin@123',
    });
    accessToken = response.body.data.accessToken;

    // Get user's organization
    const userResponse = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    organizationId = userResponse.body.data.organizationId;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('GET /api/v1/campaigns', () => {
    it('should list campaigns with valid token', async () => {
      const response = await request(app)
        .get('/api/v1/campaigns')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should fail without authentication', async () => {
      const response = await request(app).get('/api/v1/campaigns');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/campaigns with pagination', () => {
    it('should paginate results', async () => {
      const response = await request(app)
        .get('/api/v1/campaigns?page=1&perPage=10')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.perPage).toBe(10);
    });
  });
});

