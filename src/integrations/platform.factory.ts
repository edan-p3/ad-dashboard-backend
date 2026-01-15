import { PlatformType } from '@prisma/client';
import { BasePlatformAdapter, PlatformCredentials } from './base.adapter';
import { GoogleAdsAdapter } from './google-ads.adapter';
import { FacebookAdsAdapter } from './facebook.adapter';
import { ValidationError } from '../utils/errors';

export class PlatformAdapterFactory {
  static create(platformType: PlatformType, credentials: PlatformCredentials): BasePlatformAdapter {
    switch (platformType) {
      case PlatformType.GOOGLE_ADS:
        return new GoogleAdsAdapter(credentials);
      
      case PlatformType.FACEBOOK_ADS:
      case PlatformType.INSTAGRAM_ADS:
        return new FacebookAdsAdapter(credentials);
      
      case PlatformType.LINKEDIN_ADS:
        // return new LinkedInAdsAdapter(credentials);
        throw new ValidationError('LinkedIn Ads integration not yet implemented');
      
      case PlatformType.TIKTOK_ADS:
        // return new TikTokAdsAdapter(credentials);
        throw new ValidationError('TikTok Ads integration not yet implemented');
      
      default:
        throw new ValidationError(`Unsupported platform type: ${platformType}`);
    }
  }
}

