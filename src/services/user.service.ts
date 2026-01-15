import prisma from '../config/database';
import { NotFoundError, AuthorizationError } from '../utils/errors';
import { UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';

export class UserService {
  async listUsers(organizationId: string, page: number = 1, perPage: number = 20) {
    const skip = (page - 1) * perPage;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: { organizationId },
        skip,
        take: perPage,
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
      }),
      prisma.user.count({ where: { organizationId } }),
    ]);

    return {
      users,
      pagination: {
        page,
        perPage,
        total,
        totalPages: Math.ceil(total / perPage),
      },
    };
  }

  async getUser(userId: string, organizationId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, organizationId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        emailVerified: true,
        avatarUrl: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  async updateUser(
    userId: string,
    organizationId: string,
    requestingUserRole: UserRole,
    data: {
      firstName?: string;
      lastName?: string;
      role?: UserRole;
      isActive?: boolean;
    }
  ) {
    const user = await prisma.user.findFirst({
      where: { id: userId, organizationId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Only ADMIN can change roles and active status
    if ((data.role || data.isActive !== undefined) && requestingUserRole !== UserRole.ADMIN) {
      throw new AuthorizationError('Only admins can change user roles or active status');
    }

    return await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
      },
    });
  }

  async deleteUser(userId: string, organizationId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, organizationId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    await prisma.user.delete({
      where: { id: userId },
    });
  }

  async inviteUser(
    organizationId: string,
    inviterRole: UserRole,
    data: {
      email: string;
      firstName: string;
      lastName: string;
      role: UserRole;
    }
  ) {
    // Only ADMIN and MANAGER can invite users
    if (inviterRole !== UserRole.ADMIN && inviterRole !== UserRole.MANAGER) {
      throw new AuthorizationError('Only admins and managers can invite users');
    }

    // Check if user already exists
    const existing = await prisma.user.findFirst({
      where: { email: data.email, organizationId },
    });

    if (existing) {
      throw new AuthorizationError('User with this email already exists in organization');
    }

    // Generate temporary password
    const tempPassword = Math.random().toString(36).slice(-8);
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    const user = await prisma.user.create({
      data: {
        organizationId,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role,
        passwordHash,
        isActive: true,
        emailVerified: false,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });

    // TODO: Send invitation email with temp password
    // emailService.sendInvitation(user.email, tempPassword);

    return { user, tempPassword };
  }
}

export default new UserService();

