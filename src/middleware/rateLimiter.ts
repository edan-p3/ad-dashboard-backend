import rateLimit from 'express-rate-limit';
import { config } from '../config';
import { sendError } from '../utils/response';

export const generalLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(res, 'RATE_LIMIT_ERROR', 'Too many requests', 429);
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  skipSuccessfulRequests: true,
  message: 'Too many authentication attempts, please try again later',
  handler: (req, res) => {
    sendError(res, 'RATE_LIMIT_ERROR', 'Too many authentication attempts', 429);
  },
});

export const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: 'Too many report generation requests',
  handler: (req, res) => {
    sendError(res, 'RATE_LIMIT_ERROR', 'Too many report requests', 429);
  },
});

export const exportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: 'Too many export requests',
  handler: (req, res) => {
    sendError(res, 'RATE_LIMIT_ERROR', 'Too many export requests', 429);
  },
});

