import { Request, Response, NextFunction } from 'express';
import analyticsService from '../services/analytics.service';
import { sendSuccess } from '../utils/response';

export class AnalyticsController {
  async getOverview(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const { date_from, date_to } = req.query;

      const overview = await analyticsService.getOverview(
        organizationId,
        new Date(date_from as string),
        new Date(date_to as string)
      );

      sendSuccess(res, overview);
    } catch (error) {
      next(error);
    }
  }

  async getMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const { date_from, date_to, campaign_ids, platform_ids, group_by } = req.query;

      const metrics = await analyticsService.getMetrics(organizationId, {
        dateFrom: new Date(date_from as string),
        dateTo: new Date(date_to as string),
        campaignIds: campaign_ids ? (campaign_ids as string).split(',') : undefined,
        platformIds: platform_ids ? (platform_ids as string).split(',') : undefined,
        groupBy: group_by as any,
      });

      sendSuccess(res, metrics);
    } catch (error) {
      next(error);
    }
  }

  async getTrends(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const { date_from, date_to, metric } = req.query;

      const trends = await analyticsService.getTrends(
        organizationId,
        new Date(date_from as string),
        new Date(date_to as string),
        metric as string
      );

      sendSuccess(res, trends);
    } catch (error) {
      next(error);
    }
  }

  async getComparison(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const { date_from, date_to, compare_by } = req.query;

      const comparison = await analyticsService.getComparison(
        organizationId,
        new Date(date_from as string),
        new Date(date_to as string),
        compare_by as any
      );

      sendSuccess(res, comparison);
    } catch (error) {
      next(error);
    }
  }

  async getTimeSeries(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const { date_from, date_to, metrics, granularity } = req.query;

      const timeSeries = await analyticsService.getTimeSeries(
        organizationId,
        new Date(date_from as string),
        new Date(date_to as string),
        (metrics as string).split(','),
        granularity as any
      );

      sendSuccess(res, timeSeries);
    } catch (error) {
      next(error);
    }
  }
}

export default new AnalyticsController();

