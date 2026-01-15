import { Request, Response, NextFunction } from 'express';
import campaignService from '../services/campaign.service';
import { sendSuccess, sendPaginatedSuccess } from '../utils/response';

export class CampaignController {
  async createCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId, userId } = res.locals.user;
      const campaign = await campaignService.createCampaign(organizationId, userId, req.body);
      sendSuccess(res, campaign, 201);
    } catch (error) {
      next(error);
    }
  }

  async getCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const campaign = await campaignService.getCampaign(req.params.id, organizationId);
      sendSuccess(res, campaign);
    } catch (error) {
      next(error);
    }
  }

  async listCampaigns(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const { campaigns, pagination } = await campaignService.listCampaigns(organizationId, {
        page: req.query.page ? parseInt(req.query.page as string) : undefined,
        perPage: req.query.perPage ? parseInt(req.query.perPage as string) : undefined,
        status: req.query.status as any,
        platformConnectionId: req.query.platformConnectionId as string,
      });
      sendPaginatedSuccess(res, campaigns, pagination.page, pagination.perPage, pagination.total);
    } catch (error) {
      next(error);
    }
  }

  async updateCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const campaign = await campaignService.updateCampaign(
        req.params.id,
        organizationId,
        req.body
      );
      sendSuccess(res, campaign);
    } catch (error) {
      next(error);
    }
  }

  async deleteCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      await campaignService.deleteCampaign(req.params.id, organizationId);
      sendSuccess(res, { message: 'Campaign deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  async pauseCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const campaign = await campaignService.pauseCampaign(req.params.id, organizationId);
      sendSuccess(res, campaign);
    } catch (error) {
      next(error);
    }
  }

  async resumeCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const campaign = await campaignService.resumeCampaign(req.params.id, organizationId);
      sendSuccess(res, campaign);
    } catch (error) {
      next(error);
    }
  }

  async duplicateCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId, userId } = res.locals.user;
      const campaign = await campaignService.duplicateCampaign(
        req.params.id,
        organizationId,
        userId
      );
      sendSuccess(res, campaign, 201);
    } catch (error) {
      next(error);
    }
  }

  async getCampaignMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const { dateFrom, dateTo, groupBy } = req.query;
      const metrics = await campaignService.getCampaignMetrics(
        req.params.id,
        organizationId,
        new Date(dateFrom as string),
        new Date(dateTo as string),
        groupBy as string
      );
      sendSuccess(res, metrics);
    } catch (error) {
      next(error);
    }
  }

  async getBudgetPacing(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId } = res.locals.user;
      const pacing = await campaignService.getBudgetPacing(req.params.id, organizationId);
      sendSuccess(res, pacing);
    } catch (error) {
      next(error);
    }
  }
}

export default new CampaignController();

