import { PlatformType } from '@prisma/client';
import { PlatformAPIError } from '../utils/errors';
import { logger } from '../utils/logger';
import axios, { AxiosInstance, AxiosError } from 'axios';

export interface PlatformCredentials {
  accessToken: string;
  refreshToken?: string;
  accountId: string;
}

export interface PlatformCampaign {
  externalId: string;
  name: string;
  status: string;
  budget: number;
  spent: number;
  currency: string;
  startDate?: Date;
  endDate?: Date;
}

export interface PlatformMetrics {
  date: Date;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  revenue: number;
}

export abstract class BasePlatformAdapter {
  protected client: AxiosInstance;
  protected platformType: PlatformType;
  protected credentials: PlatformCredentials;

  constructor(platformType: PlatformType, credentials: PlatformCredentials, baseURL: string) {
    this.platformType = platformType;
    this.credentials = credentials;
    
    this.client = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        'Authorization': `Bearer ${credentials.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response) {
          logger.error(`${this.platformType} API Error:`, {
            status: error.response.status,
            data: error.response.data,
            url: error.config?.url,
          });

          if (error.response.status === 429) {
            // Rate limit - implement exponential backoff
            const retryAfter = error.response.headers['retry-after'];
            throw new PlatformAPIError(
              `Rate limit exceeded. Retry after ${retryAfter} seconds`,
              this.platformType
            );
          }

          if (error.response.status === 401) {
            // Token expired - needs refresh
            throw new PlatformAPIError('Authentication failed - token expired', this.platformType);
          }
        }

        throw new PlatformAPIError(
          error.message || 'Platform API request failed',
          this.platformType
        );
      }
    );
  }

  abstract fetchCampaigns(): Promise<PlatformCampaign[]>;
  abstract fetchMetrics(campaignId: string, dateFrom: Date, dateTo: Date): Promise<PlatformMetrics[]>;
  abstract syncCampaign(campaignId: string): Promise<PlatformCampaign>;
  abstract refreshAccessToken(): Promise<{ accessToken: string; refreshToken?: string }>;
}

