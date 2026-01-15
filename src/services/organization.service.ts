import prisma from '../config/database';
import { NotFoundError } from '../utils/errors';
import { SubscriptionPlan } from '@prisma/client';

export class OrganizationService {
  async getOrganization(organizationId: string) {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        _count: {
          select: {
            users: true,
            campaigns: true,
            platformConnections: true,
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundError('Organization not found');
    }

    return organization;
  }

  async updateOrganization(
    organizationId: string,
    data: {
      name?: string;
      subscriptionPlan?: SubscriptionPlan;
      billingEmail?: string;
      settings?: any;
    }
  ) {
    return await prisma.organization.update({
      where: { id: organizationId },
      data,
    });
  }

  async getMembers(organizationId: string) {
    return await prisma.user.findMany({
      where: { organizationId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async removeMember(organizationId: string, userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, organizationId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Don't allow removing the last admin
    if (user.role === 'ADMIN') {
      const adminCount = await prisma.user.count({
        where: { organizationId, role: 'ADMIN', isActive: true },
      });

      if (adminCount <= 1) {
        throw new Error('Cannot remove the last admin from organization');
      }
    }

    await prisma.user.delete({
      where: { id: userId },
    });
  }

  async updateMemberRole(organizationId: string, userId: string, role: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, organizationId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return await prisma.user.update({
      where: { id: userId },
      data: { role: role as any },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });
  }
}

export default new OrganizationService();

