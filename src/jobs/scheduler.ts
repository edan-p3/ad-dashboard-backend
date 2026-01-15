import cron from 'node-cron';
import { platformSyncQueue, budgetAlertQueue, metricAggregationQueue } from './queue';
import prisma from '../config/database';
import { logger } from '../utils/logger';
import { SyncStatus } from '@prisma/client';

export const startScheduledJobs = () => {
  // Sync active platform connections every 2 hours
  cron.schedule('0 */2 * * *', async () => {
    logger.info('Running scheduled platform sync');
    
    try {
      const connections = await prisma.platformConnection.findMany({
        where: {
          isActive: true,
          syncStatus: { not: SyncStatus.SYNCING },
        },
      });

      for (const connection of connections) {
        await platformSyncQueue.add(
          {
            platformId: connection.id,
            organizationId: connection.organizationId,
          },
          { priority: 2 }
        );
      }

      logger.info(`Queued ${connections.length} platform sync jobs`);
    } catch (error) {
      logger.error('Scheduled platform sync failed', error);
    }
  });

  // Check budget alerts every 30 minutes
  cron.schedule('*/30 * * * *', async () => {
    logger.info('Running scheduled budget alert check');
    
    try {
      const organizations = await prisma.organization.findMany({
        select: { id: true },
      });

      for (const org of organizations) {
        await budgetAlertQueue.add({ organizationId: org.id });
      }

      logger.info(`Queued ${organizations.length} budget alert check jobs`);
    } catch (error) {
      logger.error('Scheduled budget alert check failed', error);
    }
  });

  // Aggregate metrics daily at 2 AM
  cron.schedule('0 2 * * *', async () => {
    logger.info('Running scheduled metric aggregation');
    
    try {
      const organizations = await prisma.organization.findMany({
        select: { id: true },
      });

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (const org of organizations) {
        await metricAggregationQueue.add({
          organizationId: org.id,
          dateFrom: yesterday,
          dateTo: today,
        });
      }

      logger.info(`Queued ${organizations.length} metric aggregation jobs`);
    } catch (error) {
      logger.error('Scheduled metric aggregation failed', error);
    }
  });

  // Clean up expired sessions daily at 3 AM
  cron.schedule('0 3 * * *', async () => {
    logger.info('Running scheduled session cleanup');
    
    try {
      const result = await prisma.userSession.deleteMany({
        where: {
          expiresAt: { lt: new Date() },
        },
      });

      logger.info(`Cleaned up ${result.count} expired sessions`);
    } catch (error) {
      logger.error('Scheduled session cleanup failed', error);
    }
  });

  logger.info('Scheduled jobs initialized');
};

