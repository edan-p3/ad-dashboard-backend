import Bull from 'bull';
import { config } from '../config';
import { logger } from '../utils/logger';

// Create queues
export const platformSyncQueue = new Bull('platform-sync', config.redis.url, {
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 100,
  },
});

export const metricAggregationQueue = new Bull('metric-aggregation', config.redis.url, {
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: 50,
    removeOnFail: 50,
  },
});

export const reportGenerationQueue = new Bull('report-generation', config.redis.url, {
  defaultJobOptions: {
    attempts: 2,
    timeout: 300000, // 5 minutes
    removeOnComplete: 50,
    removeOnFail: 50,
  },
});

export const budgetAlertQueue = new Bull('budget-alerts', config.redis.url, {
  defaultJobOptions: {
    attempts: 2,
    removeOnComplete: 100,
  },
});

export const emailQueue = new Bull('email', config.redis.url, {
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: 100,
  },
});

// Queue event handlers
const setupQueueEvents = (queue: Bull.Queue, queueName: string) => {
  queue.on('completed', (job, result) => {
    logger.info(`Job completed in ${queueName}`, {
      jobId: job.id,
      result,
    });
  });

  queue.on('failed', (job, err) => {
    logger.error(`Job failed in ${queueName}`, {
      jobId: job?.id,
      error: err.message,
      stack: err.stack,
    });
  });

  queue.on('stalled', (job) => {
    logger.warn(`Job stalled in ${queueName}`, { jobId: job.id });
  });
};

// Setup events for all queues
setupQueueEvents(platformSyncQueue, 'platform-sync');
setupQueueEvents(metricAggregationQueue, 'metric-aggregation');
setupQueueEvents(reportGenerationQueue, 'report-generation');
setupQueueEvents(budgetAlertQueue, 'budget-alerts');
setupQueueEvents(emailQueue, 'email');

logger.info('Job queues initialized');

