import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';
import { logger } from '../utils/logger';
import { Prisma } from '@prisma/client';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userId: res.locals.user?.userId,
  });

  // Operational errors (AppError)
  if (err instanceof AppError) {
    return sendError(res, err.code, err.message, err.statusCode, err.details);
  }

  // Prisma errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return sendError(res, 'CONFLICT_ERROR', 'Resource already exists', 409, {
        field: err.meta?.target,
      });
    }
    if (err.code === 'P2025') {
      return sendError(res, 'NOT_FOUND', 'Resource not found', 404);
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 'AUTHENTICATION_ERROR', 'Invalid token', 401);
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, 'AUTHENTICATION_ERROR', 'Token expired', 401);
  }

  // Validation errors
  if (err.name === 'ZodError') {
    return sendError(res, 'VALIDATION_ERROR', 'Validation failed', 400, err);
  }

  // Default to 500 server error
  return sendError(
    res,
    'INTERNAL_ERROR',
    process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    500
  );
};

export const notFoundHandler = (req: Request, res: Response) => {
  sendError(res, 'NOT_FOUND', `Route ${req.url} not found`, 404);
};

