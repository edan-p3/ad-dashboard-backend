import prisma from '../config/database';
import { Prisma } from '@prisma/client';
import { aggregateMetrics, calculateGrowthRate } from '../utils/metrics';
import { cacheUtils } from '../config/redis';
import { startOfDay, endOfDay, subDays, format } from 'date-fns';

export class AnalyticsService {
  private CACHE_TTL = 3600; // 1 hour

  async getOverview(organizationId: string, dateFrom: Date, dateTo: Date) {
    const cacheKey = `analytics:overview:${organizationId}:${dateFrom.getTime()}:${dateTo.getTime()}`;
    const cached = await cacheUtils.get(cacheKey);
    if (cached) return cached;

    // Get all campaigns for the organization
    const campaigns = await prisma.campaign.findMany({
      where: { organizationId },
      select: { id: true },
    });

    const campaignIds = campaigns.map((c) => c.id);

    // Aggregate metrics for the period
    const metrics = await prisma.campaignMetric.findMany({
      where: {
        campaignId: { in: campaignIds },
        timestamp: {
          gte: dateFrom,
          lte: dateTo,
        },
      },
    });

    const aggregated = aggregateMetrics(metrics);

    // Get metrics for previous period for comparison
    const periodDays = Math.ceil((dateTo.getTime() - dateFrom.getTime()) / (1000 * 60 * 60 * 24));
    const previousFrom = subDays(dateFrom, periodDays);
    const previousTo = subDays(dateTo, periodDays);

    const previousMetrics = await prisma.campaignMetric.findMany({
      where: {
        campaignId: { in: campaignIds },
        timestamp: {
          gte: previousFrom,
          lte: previousTo,
        },
      },
    });

    const previousAggregated = aggregateMetrics(previousMetrics);

    const overview = {
      currentPeriod: aggregated,
      previousPeriod: previousAggregated,
      growth: {
        impressions: calculateGrowthRate(aggregated.impressions, previousAggregated.impressions),
        clicks: calculateGrowthRate(aggregated.clicks, previousAggregated.clicks),
        conversions: calculateGrowthRate(aggregated.conversions, previousAggregated.conversions),
        spend: calculateGrowthRate(aggregated.spend, previousAggregated.spend),
        revenue: calculateGrowthRate(aggregated.revenue, previousAggregated.revenue),
      },
      activeCampaigns: campaigns.length,
    };

    await cacheUtils.set(cacheKey, overview, this.CACHE_TTL);
    return overview;
  }

  async getMetrics(
    organizationId: string,
    filters: {
      dateFrom: Date;
      dateTo: Date;
      campaignIds?: string[];
      platformIds?: string[];
      groupBy?: 'day' | 'week' | 'month';
    }
  ) {
    const campaigns = await prisma.campaign.findMany({
      where: {
        organizationId,
        ...(filters.campaignIds && { id: { in: filters.campaignIds } }),
        ...(filters.platformIds && { platformConnectionId: { in: filters.platformIds } }),
      },
      select: { id: true, name: true },
    });

    const campaignIds = campaigns.map((c) => c.id);

    const metrics = await prisma.campaignMetric.findMany({
      where: {
        campaignId: { in: campaignIds },
        timestamp: {
          gte: filters.dateFrom,
          lte: filters.dateTo,
        },
      },
      orderBy: { timestamp: 'asc' },
    });

    // Group metrics by the specified period
    const grouped = this.groupMetricsByPeriod(metrics, filters.groupBy || 'day');

    return {
      campaigns,
      metrics: grouped,
      summary: aggregateMetrics(metrics),
    };
  }

  async getTrends(organizationId: string, dateFrom: Date, dateTo: Date, metric: string) {
    const campaigns = await prisma.campaign.findMany({
      where: { organizationId },
      select: { id: true },
    });

    const campaignIds = campaigns.map((c) => c.id);

    const metrics = await prisma.campaignMetric.findMany({
      where: {
        campaignId: { in: campaignIds },
        timestamp: {
          gte: dateFrom,
          lte: dateTo,
        },
      },
      orderBy: { timestamp: 'asc' },
    });

    // Group by day and calculate trend
    const dailyData = this.groupMetricsByPeriod(metrics, 'day');

    return {
      metric,
      data: dailyData.map((d: any) => ({
        date: d.date,
        value: d[metric] || 0,
      })),
    };
  }

  async getComparison(
    organizationId: string,
    dateFrom: Date,
    dateTo: Date,
    compareBy: 'campaign' | 'platform'
  ) {
    const campaigns = await prisma.campaign.findMany({
      where: { organizationId },
      include: {
        platformConnection: {
          select: {
            id: true,
            platformType: true,
          },
        },
      },
    });

    const campaignIds = campaigns.map((c) => c.id);

    const metrics = await prisma.campaignMetric.findMany({
      where: {
        campaignId: { in: campaignIds },
        timestamp: {
          gte: dateFrom,
          lte: dateTo,
        },
      },
    });

    if (compareBy === 'campaign') {
      // Group metrics by campaign
      const byCampaign = campaigns.map((campaign) => {
        const campaignMetrics = metrics.filter((m) => m.campaignId === campaign.id);
        return {
          campaignId: campaign.id,
          campaignName: campaign.name,
          metrics: aggregateMetrics(campaignMetrics),
        };
      });

      return { compareBy, data: byCampaign };
    } else {
      // Group by platform
      const platformMap = new Map();

      campaigns.forEach((campaign) => {
        const platformType = campaign.platformConnection.platformType;
        if (!platformMap.has(platformType)) {
          platformMap.set(platformType, []);
        }
        platformMap.get(platformType).push(campaign.id);
      });

      const byPlatform = Array.from(platformMap.entries()).map(([platformType, campaignIds]) => {
        const platformMetrics = metrics.filter((m) => campaignIds.includes(m.campaignId));
        return {
          platform: platformType,
          metrics: aggregateMetrics(platformMetrics),
        };
      });

      return { compareBy, data: byPlatform };
    }
  }

  async getTimeSeries(
    organizationId: string,
    dateFrom: Date,
    dateTo: Date,
    metrics: string[],
    granularity: 'hour' | 'day' | 'week' | 'month'
  ) {
    const campaigns = await prisma.campaign.findMany({
      where: { organizationId },
      select: { id: true },
    });

    const campaignIds = campaigns.map((c) => c.id);

    const data = await prisma.campaignMetric.findMany({
      where: {
        campaignId: { in: campaignIds },
        timestamp: {
          gte: dateFrom,
          lte: dateTo,
        },
      },
      orderBy: { timestamp: 'asc' },
    });

    const grouped = this.groupMetricsByPeriod(data, granularity);

    return {
      granularity,
      metrics,
      timeSeries: grouped,
    };
  }

  private groupMetricsByPeriod(metrics: any[], groupBy: 'hour' | 'day' | 'week' | 'month') {
    const grouped = new Map();

    metrics.forEach((metric) => {
      let key: string;
      const date = new Date(metric.timestamp);

      switch (groupBy) {
        case 'hour':
          key = format(date, 'yyyy-MM-dd HH:00');
          break;
        case 'day':
          key = format(date, 'yyyy-MM-dd');
          break;
        case 'week':
          key = format(date, 'yyyy-ww');
          break;
        case 'month':
          key = format(date, 'yyyy-MM');
          break;
        default:
          key = format(date, 'yyyy-MM-dd');
      }

      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key).push(metric);
    });

    return Array.from(grouped.entries()).map(([date, metrics]) => ({
      date,
      ...aggregateMetrics(metrics),
    }));
  }
}

export default new AnalyticsService();

