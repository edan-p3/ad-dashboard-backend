import prisma from '../config/database';
import { NotFoundError } from '../utils/errors';
import { AllocationType, AlertType, Severity } from '@prisma/client';

export class BudgetService {
  async createAllocation(
    organizationId: string,
    createdBy: string,
    data: {
      campaignId: string;
      amount: number;
      periodStart: Date;
      periodEnd: Date;
      allocationType: AllocationType;
    }
  ) {
    // Verify campaign belongs to organization
    const campaign = await prisma.campaign.findFirst({
      where: { id: data.campaignId, organizationId },
    });

    if (!campaign) {
      throw new NotFoundError('Campaign not found');
    }

    return await prisma.budgetAllocation.create({
      data: {
        organizationId,
        createdBy,
        ...data,
      },
    });
  }

  async listAllocations(organizationId: string, campaignId?: string) {
    return await prisma.budgetAllocation.findMany({
      where: {
        organizationId,
        ...(campaignId && { campaignId }),
      },
      include: {
        campaign: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getBudgetOverview(organizationId: string) {
    const campaigns = await prisma.campaign.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        budgetTotal: true,
        budgetSpent: true,
        status: true,
      },
    });

    const totalBudget = campaigns.reduce((sum, c) => sum + (c.budgetTotal || 0), 0);
    const totalSpent = campaigns.reduce((sum, c) => sum + c.budgetSpent, 0);
    const remaining = totalBudget - totalSpent;

    return {
      totalBudget,
      totalSpent,
      remaining,
      spentPercentage: totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0,
      campaignCount: campaigns.length,
      campaigns: campaigns.map((c) => ({
        id: c.id,
        name: c.name,
        budgetTotal: c.budgetTotal,
        budgetSpent: c.budgetSpent,
        remaining: (c.budgetTotal || 0) - c.budgetSpent,
        spentPercentage: c.budgetTotal ? (c.budgetSpent / c.budgetTotal) * 100 : 0,
        status: c.status,
      })),
    };
  }

  async getForecast(organizationId: string, campaignId: string, days: number = 30) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, organizationId },
    });

    if (!campaign) {
      throw new NotFoundError('Campaign not found');
    }

    // Get historical spend data
    const metrics = await prisma.campaignMetric.findMany({
      where: { campaignId },
      orderBy: { timestamp: 'desc' },
      take: 30, // Last 30 days
    });

    if (metrics.length === 0) {
      return {
        campaignId,
        forecast: [],
        projectedSpend: 0,
        projectedDate: null,
      };
    }

    // Calculate average daily spend
    const totalSpend = metrics.reduce((sum, m) => sum + m.spend, 0);
    const avgDailySpend = totalSpend / metrics.length;

    // Project future spend
    const projectedSpend = avgDailySpend * days;
    const remainingBudget = (campaign.budgetTotal || 0) - campaign.budgetSpent;
    const daysUntilBudgetExhausted = remainingBudget > 0 ? remainingBudget / avgDailySpend : 0;

    return {
      campaignId,
      currentSpend: campaign.budgetSpent,
      budgetTotal: campaign.budgetTotal,
      remainingBudget,
      avgDailySpend,
      projectedSpend: projectedSpend + campaign.budgetSpent,
      daysUntilBudgetExhausted: Math.ceil(daysUntilBudgetExhausted),
    };
  }

  async listAlerts(organizationId: string, onlyUnresolved: boolean = true) {
    return await prisma.budgetAlert.findMany({
      where: {
        organizationId,
        ...(onlyUnresolved && { isResolved: false }),
      },
      include: {
        campaign: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [{ severity: 'desc' }, { triggeredAt: 'desc' }],
    });
  }

  async createAlert(
    organizationId: string,
    data: {
      campaignId?: string;
      alertType: AlertType;
      thresholdValue: number;
      currentValue: number;
      severity: Severity;
    }
  ) {
    return await prisma.budgetAlert.create({
      data: {
        organizationId,
        ...data,
      },
    });
  }

  async resolveAlert(alertId: string, organizationId: string) {
    const alert = await prisma.budgetAlert.findFirst({
      where: { id: alertId, organizationId },
    });

    if (!alert) {
      throw new NotFoundError('Alert not found');
    }

    return await prisma.budgetAlert.update({
      where: { id: alertId },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
      },
    });
  }

  async checkBudgetAlerts(organizationId: string) {
    const campaigns = await prisma.campaign.findMany({
      where: {
        organizationId,
        status: 'ACTIVE',
        budgetTotal: { not: null },
      },
    });

    const alerts = [];

    for (const campaign of campaigns) {
      const spentPercentage = (campaign.budgetSpent / campaign.budgetTotal!) * 100;

      // Check for overspend alerts
      if (spentPercentage >= 100 && !await this.hasActiveAlert(campaign.id, AlertType.OVERSPEND)) {
        alerts.push(
          await this.createAlert(organizationId, {
            campaignId: campaign.id,
            alertType: AlertType.OVERSPEND,
            thresholdValue: campaign.budgetTotal!,
            currentValue: campaign.budgetSpent,
            severity: Severity.CRITICAL,
          })
        );
      } else if (
        spentPercentage >= 80 &&
        spentPercentage < 100 &&
        !await this.hasActiveAlert(campaign.id, AlertType.PACE_AHEAD)
      ) {
        alerts.push(
          await this.createAlert(organizationId, {
            campaignId: campaign.id,
            alertType: AlertType.PACE_AHEAD,
            thresholdValue: campaign.budgetTotal! * 0.8,
            currentValue: campaign.budgetSpent,
            severity: Severity.WARNING,
          })
        );
      }
    }

    return alerts;
  }

  private async hasActiveAlert(campaignId: string, alertType: AlertType): Promise<boolean> {
    const count = await prisma.budgetAlert.count({
      where: {
        campaignId,
        alertType,
        isResolved: false,
      },
    });

    return count > 0;
  }
}

export default new BudgetService();

