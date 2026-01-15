import { PlatformType } from '@prisma/client';
import {
  BasePlatformAdapter,
  PlatformCredentials,
  PlatformCampaign,
  PlatformMetrics,
} from './base.adapter';
import { format } from 'date-fns';

export class FacebookAdsAdapter extends BasePlatformAdapter {
  constructor(credentials: PlatformCredentials) {
    super(PlatformType.FACEBOOK_ADS, credentials, 'https://graph.facebook.com/v18.0');
  }

  async fetchCampaigns(): Promise<PlatformCampaign[]> {
    try {
      // const response = await this.client.get(`/act_${this.credentials.accountId}/campaigns`, {
      //   params: {
      //     fields: 'id,name,status,daily_budget,lifetime_budget,spend_cap',
      //   },
      // });

      return [];
    } catch (error) {
      throw error;
    }
  }

  async fetchMetrics(campaignId: string, dateFrom: Date, dateTo: Date): Promise<PlatformMetrics[]> {
    try {
      // const response = await this.client.get(`/${campaignId}/insights`, {
      //   params: {
      //     time_range: {
      //       since: format(dateFrom, 'yyyy-MM-dd'),
      //       until: format(dateTo, 'yyyy-MM-dd'),
      //     },
      //     fields: 'impressions,clicks,conversions,spend,purchase_roas',
      //     time_increment: 1,
      //   },
      // });

      return [];
    } catch (error) {
      throw error;
    }
  }

  async syncCampaign(campaignId: string): Promise<PlatformCampaign> {
    try {
      return {
        externalId: campaignId,
        name: 'Mock Facebook Campaign',
        status: 'ACTIVE',
        budget: 2000,
        spent: 800,
        currency: 'USD',
      };
    } catch (error) {
      throw error;
    }
  }

  async refreshAccessToken(): Promise<{ accessToken: string }> {
    try {
      // Facebook long-lived tokens don't need frequent refresh
      // This would be used to exchange short-lived for long-lived tokens
      return { accessToken: this.credentials.accessToken };
    } catch (error) {
      throw error;
    }
  }
}

