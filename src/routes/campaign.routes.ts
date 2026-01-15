import { Router } from 'express';
import campaignController from '../controllers/campaign.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';
import {
  createCampaignSchema,
  updateCampaignSchema,
  getCampaignSchema,
  listCampaignsSchema,
  campaignMetricsSchema,
} from '../validators/campaign.validators';
import { UserRole } from '@prisma/client';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @swagger
 * /api/v1/campaigns:
 *   get:
 *     tags: [Campaigns]
 *     summary: List all campaigns
 *     security:
 *       - bearerAuth: []
 */
router.get('/', validate(listCampaignsSchema), campaignController.listCampaigns);

/**
 * @swagger
 * /api/v1/campaigns:
 *   post:
 *     tags: [Campaigns]
 *     summary: Create a new campaign
 *     security:
 *       - bearerAuth: []
 */
router.post(
  '/',
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(createCampaignSchema),
  campaignController.createCampaign
);

/**
 * @swagger
 * /api/v1/campaigns/{id}:
 *   get:
 *     tags: [Campaigns]
 *     summary: Get campaign by ID
 *     security:
 *       - bearerAuth: []
 */
router.get('/:id', validate(getCampaignSchema), campaignController.getCampaign);

/**
 * @swagger
 * /api/v1/campaigns/{id}:
 *   patch:
 *     tags: [Campaigns]
 *     summary: Update campaign
 *     security:
 *       - bearerAuth: []
 */
router.patch(
  '/:id',
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(updateCampaignSchema),
  campaignController.updateCampaign
);

/**
 * @swagger
 * /api/v1/campaigns/{id}:
 *   delete:
 *     tags: [Campaigns]
 *     summary: Delete campaign
 *     security:
 *       - bearerAuth: []
 */
router.delete(
  '/:id',
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(getCampaignSchema),
  campaignController.deleteCampaign
);

/**
 * @swagger
 * /api/v1/campaigns/{id}/pause:
 *   post:
 *     tags: [Campaigns]
 *     summary: Pause campaign
 *     security:
 *       - bearerAuth: []
 */
router.post(
  '/:id/pause',
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(getCampaignSchema),
  campaignController.pauseCampaign
);

/**
 * @swagger
 * /api/v1/campaigns/{id}/resume:
 *   post:
 *     tags: [Campaigns]
 *     summary: Resume campaign
 *     security:
 *       - bearerAuth: []
 */
router.post(
  '/:id/resume',
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(getCampaignSchema),
  campaignController.resumeCampaign
);

/**
 * @swagger
 * /api/v1/campaigns/{id}/duplicate:
 *   post:
 *     tags: [Campaigns]
 *     summary: Duplicate campaign
 *     security:
 *       - bearerAuth: []
 */
router.post(
  '/:id/duplicate',
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(getCampaignSchema),
  campaignController.duplicateCampaign
);

/**
 * @swagger
 * /api/v1/campaigns/{id}/metrics:
 *   get:
 *     tags: [Campaigns]
 *     summary: Get campaign metrics
 *     security:
 *       - bearerAuth: []
 */
router.get(
  '/:id/metrics',
  validate(campaignMetricsSchema),
  campaignController.getCampaignMetrics
);

/**
 * @swagger
 * /api/v1/campaigns/{id}/budget-pacing:
 *   get:
 *     tags: [Campaigns]
 *     summary: Get campaign budget pacing
 *     security:
 *       - bearerAuth: []
 */
router.get(
  '/:id/budget-pacing',
  validate(getCampaignSchema),
  campaignController.getBudgetPacing
);

export default router;

