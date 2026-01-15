import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../utils/jwt';
import { AuthenticationError, AuthorizationError } from '../utils/errors';
import prisma from '../config/database';
import { UserRole } from '@prisma/client';

declare global {
  namespace Express {
    interface Locals {
      user?: TokenPayload;
      requestId: string;
    }
  }
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('No token provided');
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, isActive: true, role: true, organizationId: true },
    });

    if (!user || !user.isActive) {
      throw new AuthenticationError('User not found or inactive');
    }

    res.locals.user = payload;
    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user;

    if (!user) {
      return next(new AuthenticationError());
    }

    if (!roles.includes(user.role as UserRole)) {
      return next(new AuthorizationError('Insufficient permissions'));
    }

    next();
  };
};

export const checkOrganizationAccess = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = res.locals.user;
    if (!user) {
      throw new AuthenticationError();
    }

    const organizationId = req.params.organizationId || req.body.organizationId;

    if (organizationId && organizationId !== user.organizationId) {
      throw new AuthorizationError('Access denied to this organization');
    }

    next();
  } catch (error) {
    next(error);
  }
};

