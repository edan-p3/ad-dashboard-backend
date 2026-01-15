import prisma from '../config/database';
import { NotFoundError, AuthorizationError, ValidationError } from '../utils/errors';
import { CampaignStatus, Campaign, Prisma } from '@prisma/client';
import { cacheUtils } from '../config/redis';
import { calculateMetrics } from '../utils/metrics';

export class CampaignService {
  private CACHE_TTL = 900; // 15 minutes

  async createCampaign(organizationId: string, createdBy: string, data: any): Promise<Campaign> {
    // Verify platform connection belongs to organization
    const platformConnection = await prisma.platformConnection.findFirst({
      where: {
        id: data.platformConnectionId,
        organizationId,
      },
    });

    if (!platformConnection) {
      throw new NotFoundError('Platform connection not found');
    }

    const campaign = await prisma.campaign.create({
      data: {
        ...data,
        organizationId,
        createdBy,
      },
    });

    // Invalidate cache
    await cacheUtils.delPattern(`campaigns:org:${organizationId}:*`);

    return campaign;
  }

  async getCampaign(campaignId: string, organizationId: string): Promise<Campaign> {
    const cacheKey = `campaign:${campaignId}`;
    const cached = await cacheUtils.get<Campaign>(cacheKey);

    if (cached) {
      return cached;
    }

    const campaign = await prisma.campaign.findFirst({
      where: {
        id: campaignId,
        organizationId,
      },
      include: {
        platformConnection: {
          select: {
            id: true,
            platformType: true,
            accountName: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundError('Campaign not found');
    }

    await cacheUtils.set(cacheKey, campaign, this.CACHE_TTL);

    return campaign;
  }

  async listCampaigns(
    organizationId: string,
    filters: {
      page?: number;
      perPage?: number;
      status?: CampaignStatus;
      platformConnectionId?: string;
    }
  ) {
    const page = filters.page || 1;
    const perPage = Math.min(filters.perPage || 20, 100);
    const skip = (page - 1) * perPage;

    const where: Prisma.CampaignWhereInput = {
      organizationId,
      ...(filters.status && { status: filters.status }),
      ...(filters.platformConnectionId && { platformConnectionId: filters.platformConnectionId }),
    };

    const [campaigns, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        skip,
        take: perPage,
        orderBy: { createdAt: 'desc' },
        include: {
          platformConnection: {
            select: {
              id: true,
              platformType: true,
              accountName: true,
            },
          },
        },
      }),
      prisma.campaign.count({ where }),
    ]);

    return {
      campaigns,
      pagination: {
        page,
        perPage,
        total,
        totalPages: Math.ceil(total / perPage),
      },
    };
  }

  async updateCampaign(
    campaignId: string,
    organizationId: string,
    data: Partial<Campaign>
  ): Promise<Campaign> {
    // Verify campaign belongs to organization
    const existing = await prisma.campaign.findFirst({
      where: { id: campaignId, organizationId },
    });

    if (!existing) {
      throw new NotFoundError('Campaign not found');
    }

    const updated = await prisma.campaign.update({
      where: { id: campaignId },
      data,
    });

    // Invalidate cache
    await cacheUtils.del(`campaign:${campaignId}`);
    await cacheUtils.delPattern(`campaigns:org:${organizationId}:*`);

    return updated;
  }

  async deleteCampaign(campaignId: string, organizationId: string): Promise<void> {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, organizationId },
    });

    if (!campaign) {
      throw new NotFoundError('Campaign not found');
    }

    await prisma.campaign.delete({
      where: { id: campaignId },
    });

    // Invalidate cache
    await cacheUtils.del(`campaign:${campaignId}`);
    await cacheUtils.delPattern(`campaigns:org:${organizationId}:*`);
  }

  async pauseCampaign(campaignId: string, organizationId: string): Promise<Campaign> {
    return this.updateCampaign(campaignId, organizationId, {
      status: CampaignStatus.PAUSED,
    });
  }

  async resumeCampaign(campaignId: string, organizationId: string): Promise<Campaign> {
    return this.updateCampaign(campaignId, organizationId, {
      status: CampaignStatus.ACTIVE,
    });
  }

  async duplicateCampaign(campaignId: string, organizationId: string, createdBy: string) {
    const original = await this.getCampaign(campaignId, organizationId);

    const duplicate = await prisma.campaign.create({
      data: {
        organizationId: original.organizationId,
        platformConnectionId: original.platformConnectionId,
        externalCampaignId: `${original.externalCampaignId}_copy`,
        name: `${original.name} (Copy)`,
        status: CampaignStatus.DRAFT,
        objective: original.objective,
        budgetTotal: original.budgetTotal,
        budgetDaily: original.budgetDaily,
        currency: original.currency,
        targeting: original.targeting,
        creativeAssets: original.creativeAssets,
        createdBy,
      },
    });

    await cacheUtils.delPattern(`campaigns:org:${organizationId}:*`);

    return duplicate;
  }

  async getCampaignMetrics(
    campaignId: string,
    organizationId: string,
    dateFrom: Date,
    dateTo: Date,
    groupBy?: string
  ) {
    // Verify campaign belongs to organization
    const campaign = await this.getCampaign(campaignId, organizationId);

    const metrics = await prisma.campaignMetric.findMany({
      where: {
        campaignId,
        timestamp: {
          gte: dateFrom,
          lte: dateTo,
        },
      },
      orderBy: { timestamp: 'asc' },
    });

    // Calculate aggregated metrics
    const aggregated = metrics.reduce(
      (acc, metric) => ({
        impressions: acc.impressions + metric.impressions,
        clicks: acc.clicks + metric.clicks,
        conversions: acc.conversions + metric.conversions,
        spend: acc.spend + metric.spend,
        revenue: acc.revenue + metric.revenue,
      }),
      { impressions: 0, clicks: 0, conversions: 0, spend: 0, revenue: 0 }
    );

    const calculated = calculateMetrics(aggregated);

    return {
      campaign: {
        id: campaign.id,
        name: campaign.name,
      },
      dateRange: {
        from: dateFrom,
        to: dateTo,
      },
      metrics: calculated,
      timeSeries: metrics.map((m) => ({
        timestamp: m.timestamp,
        impressions: m.impressions,
        clicks: m.clicks,
        conversions: m.conversions,
        spend: m.spend,
        revenue: m.revenue,
        ctr: m.ctr,
        cpc: m.cpc,
        cpa: m.cpa,
        roas: m.roas,
      })),
    };
  }

  async getBudgetPacing(campaignId: string, organizationId: string) {
    const campaign = await this.getCampaign(campaignId, organizationId);

    if (!campaign.budgetTotal || !campaign.startDate || !campaign.endDate) {
      throw new ValidationError('Campaign must have budget and date range for pacing calculation');
    }

    const now = new Date();
    const totalDays = Math.ceil(
      (campaign.endDate.getTime() - campaign.startDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const elapsedDays = Math.ceil(
      (now.getTime() - campaign.startDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const remainingDays = totalDays - elapsedDays;

    const expectedSpend = (campaign.budgetTotal / totalDays) * elapsedDays;
    const actualSpend = campaign.budgetSpent;
    const pace = expectedSpend > 0 ? (actualSpend / expectedSpend) * 100 : 0;

    const remainingBudget = campaign.budgetTotal - actualSpend;
    const recommendedDailySpend = remainingDays > 0 ? remainingBudget / remainingDays : 0;

    return {
      campaignId: campaign.id,
      budgetTotal: campaign.budgetTotal,
      budgetSpent: actualSpend,
      budgetRemaining: remainingBudget,
      spendPercentage: (actualSpend / campaign.budgetTotal) * 100,
      expectedSpend,
      pace,
      paceStatus:
        pace > 120 ? 'ahead' : pace < 80 ? 'behind' : 'on_track',
      totalDays,
      elapsedDays,
      remainingDays,
      recommendedDailySpend,
    };
  }
}

export default new CampaignService();

