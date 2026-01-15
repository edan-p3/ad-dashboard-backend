import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

export const requestId = (req: Request, res: Response, next: NextFunction) => {
  const id = req.headers['x-request-id'] || crypto.randomUUID();
  res.locals.requestId = id as string;
  res.setHeader('X-Request-ID', id as string);
  next();
};

