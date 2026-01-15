import { Router } from 'express';
import analyticsController from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @swagger
 * /api/v1/analytics/overview:
 *   get:
 *     tags: [Analytics]
 *     summary: Get analytics overview
 *     security:
 *       - bearerAuth: []
 */
router.get('/overview', analyticsController.getOverview);

/**
 * @swagger
 * /api/v1/analytics/metrics:
 *   get:
 *     tags: [Analytics]
 *     summary: Get detailed metrics
 *     security:
 *       - bearerAuth: []
 */
router.get('/metrics', analyticsController.getMetrics);

/**
 * @swagger
 * /api/v1/analytics/trends:
 *   get:
 *     tags: [Analytics]
 *     summary: Get metric trends
 *     security:
 *       - bearerAuth: []
 */
router.get('/trends', analyticsController.getTrends);

/**
 * @swagger
 * /api/v1/analytics/comparison:
 *   get:
 *     tags: [Analytics]
 *     summary: Get comparison analysis
 *     security:
 *       - bearerAuth: []
 */
router.get('/comparison', analyticsController.getComparison);

/**
 * @swagger
 * /api/v1/analytics/time-series:
 *   get:
 *     tags: [Analytics]
 *     summary: Get time series data
 *     security:
 *       - bearerAuth: []
 */
router.get('/time-series', analyticsController.getTimeSeries);

export default router;

