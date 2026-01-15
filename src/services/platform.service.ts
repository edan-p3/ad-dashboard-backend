import prisma from '../config/database';
import { PlatformType, SyncStatus } from '@prisma/client';
import { NotFoundError, ValidationError } from '../utils/errors';
import { encrypt, decrypt } from '../utils/encryption';
import { PlatformAdapterFactory } from '../integrations/platform.factory';
import { logger } from '../utils/logger';

export class PlatformService {
  async connectPlatform(
    organizationId: string,
    data: {
      platformType: PlatformType;
      accountId: string;
      accountName: string;
      accessToken: string;
      refreshToken?: string;
      tokenExpiresAt?: Date;
    }
  ) {
    // Encrypt tokens before storing
    const encryptedAccessToken = encrypt(data.accessToken);
    const encryptedRefreshToken = data.refreshToken ? encrypt(data.refreshToken) : null;

    const connection = await prisma.platformConnection.create({
      data: {
        organizationId,
        platformType: data.platformType,
        accountId: data.accountId,
        accountName: data.accountName,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt: data.tokenExpiresAt,
        isActive: true,
        syncStatus: SyncStatus.HEALTHY,
      },
    });

    return connection;
  }

  async disconnectPlatform(platformId: string, organizationId: string) {
    const connection = await prisma.platformConnection.findFirst({
      where: { id: platformId, organizationId },
    });

    if (!connection) {
      throw new NotFoundError('Platform connection not found');
    }

    await prisma.platformConnection.delete({
      where: { id: platformId },
    });
  }

  async listPlatforms(organizationId: string) {
    return await prisma.platformConnection.findMany({
      where: { organizationId },
      select: {
        id: true,
        platformType: true,
        accountId: true,
        accountName: true,
        isActive: true,
        lastSyncAt: true,
        syncStatus: true,
        syncErrorMessage: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async getPlatform(platformId: string, organizationId: string) {
    const connection = await prisma.platformConnection.findFirst({
      where: { id: platformId, organizationId },
      select: {
        id: true,
        platformType: true,
        accountId: true,
        accountName: true,
        isActive: true,
        lastSyncAt: true,
        syncStatus: true,
        syncErrorMessage: true,
        tokenExpiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!connection) {
      throw new NotFoundError('Platform connection not found');
    }

    return connection;
  }

  async syncPlatform(platformId: string, organizationId: string) {
    const connection = await prisma.platformConnection.findFirst({
      where: { id: platformId, organizationId },
    });

    if (!connection) {
      throw new NotFoundError('Platform connection not found');
    }

    if (!connection.isActive) {
      throw new ValidationError('Platform connection is not active');
    }

    try {
      // Update sync status to syncing
      await prisma.platformConnection.update({
        where: { id: platformId },
        data: { syncStatus: SyncStatus.SYNCING },
      });

      // Decrypt tokens
      const accessToken = decrypt(connection.accessToken);
      const refreshToken = connection.refreshToken ? decrypt(connection.refreshToken) : undefined;

      // Create adapter
      const adapter = PlatformAdapterFactory.create(connection.platformType, {
        accessToken,
        refreshToken,
        accountId: connection.accountId,
      });

      // Fetch campaigns from platform
      const platformCampaigns = await adapter.fetchCampaigns();

      // Sync campaigns to database
      for (const platformCampaign of platformCampaigns) {
        await this.syncCampaignData(connection.id, organizationId, platformCampaign);
      }

      // Update sync status
      await prisma.platformConnection.update({
        where: { id: platformId },
        data: {
          syncStatus: SyncStatus.HEALTHY,
          lastSyncAt: new Date(),
          syncErrorMessage: null,
        },
      });

      logger.info(`Platform sync completed successfully: ${platformId}`);

      return { success: true, campaignsSynced: platformCampaigns.length };
    } catch (error: any) {
      logger.error(`Platform sync failed: ${platformId}`, error);

      await prisma.platformConnection.update({
        where: { id: platformId },
        data: {
          syncStatus: SyncStatus.ERROR,
          syncErrorMessage: error.message,
        },
      });

      throw error;
    }
  }

  private async syncCampaignData(
    platformConnectionId: string,
    organizationId: string,
    platformCampaign: any
  ) {
    // Check if campaign exists
    const existing = await prisma.campaign.findFirst({
      where: {
        platformConnectionId,
        externalCampaignId: platformCampaign.externalId,
      },
    });

    if (existing) {
      // Update existing campaign
      await prisma.campaign.update({
        where: { id: existing.id },
        data: {
          name: platformCampaign.name,
          budgetSpent: platformCampaign.spent,
          lastSyncedAt: new Date(),
        },
      });
    }
    // Note: We don't auto-create campaigns from platform sync
    // Users create campaigns through the API which then sync with platform
  }

  async getSyncStatus(platformId: string, organizationId: string) {
    const connection = await this.getPlatform(platformId, organizationId);

    return {
      platformId: connection.id,
      platformType: connection.platformType,
      syncStatus: connection.syncStatus,
      lastSyncAt: connection.lastSyncAt,
      errorMessage: connection.syncErrorMessage,
    };
  }
}

export default new PlatformService();

