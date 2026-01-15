import { z } from 'zod';
import { CampaignStatus, CampaignObjective } from '@prisma/client';

export const createCampaignSchema = z.object({
  body: z.object({
    platformConnectionId: z.string().uuid('Invalid platform connection ID'),
    externalCampaignId: z.string().min(1, 'External campaign ID is required'),
    name: z.string().min(1, 'Campaign name is required'),
    objective: z.nativeEnum(CampaignObjective),
    budgetTotal: z.number().positive().optional(),
    budgetDaily: z.number().positive().optional(),
    currency: z.string().length(3).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    targeting: z.any().optional(),
    creativeAssets: z.any().optional(),
  }),
});

export const updateCampaignSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid campaign ID'),
  }),
  body: z.object({
    name: z.string().min(1).optional(),
    status: z.nativeEnum(CampaignStatus).optional(),
    objective: z.nativeEnum(CampaignObjective).optional(),
    budgetTotal: z.number().positive().optional(),
    budgetDaily: z.number().positive().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    targeting: z.any().optional(),
    creativeAssets: z.any().optional(),
  }),
});

export const getCampaignSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid campaign ID'),
  }),
});

export const listCampaignsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    perPage: z.string().regex(/^\d+$/).transform(Number).optional(),
    status: z.nativeEnum(CampaignStatus).optional(),
    platformConnectionId: z.string().uuid().optional(),
  }),
});

export const campaignMetricsSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid campaign ID'),
  }),
  query: z.object({
    dateFrom: z.string().datetime(),
    dateTo: z.string().datetime(),
    groupBy: z.enum(['hour', 'day', 'week', 'month']).optional(),
  }),
});

