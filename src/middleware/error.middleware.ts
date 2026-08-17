import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';
import { env } from '../config/env';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
}

function mapPrismaError(err: Prisma.PrismaClientKnownRequestError): AppError {
  switch (err.code) {
    case 'P2002':
      return new AppError(
        `A record with this ${(err.meta?.target as string[])?.join(', ') || 'value'} already exists`,
        409,
        'DUPLICATE_RECORD',
      );
    case 'P2025':
      return new AppError('Record not found', 404, 'NOT_FOUND');
    case 'P2003':
      return new AppError('Invalid reference to a related record', 400, 'FOREIGN_KEY_ERROR');
    default:
      return new AppError('Database error', 500, 'DATABASE_ERROR');
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  let appError: AppError;

  if (err instanceof AppError) {
    appError = err;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    appError = mapPrismaError(err);
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    appError = new AppError('Invalid or expired token', 401, 'INVALID_TOKEN');
  } else {
    appError = new AppError(
      env.NODE_ENV === 'production' ? 'Something went wrong' : err.message,
      500,
      'INTERNAL_ERROR',
    );
  }

  if (appError.statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} — ${err.message}`, { stack: err.stack });
  } else {
    logger.warn(`${req.method} ${req.originalUrl} — ${appError.message}`);
  }

  res.status(appError.statusCode).json({
    success: false,
    message: appError.message,
    code: appError.code,
    ...(appError.details ? { details: appError.details } : {}),
    ...(env.NODE_ENV !== 'production' && appError.statusCode >= 500 ? { stack: err.stack } : {}),
  });
}
