import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import hpp from 'hpp';
import xssClean from 'xss-clean';
import swaggerUi from 'swagger-ui-express';
import expressWinston from 'express-winston';
import path from 'path';
import { env } from './config/env';
import { logger } from './config/logger';
import { swaggerSpec } from './config/swagger';
import apiRoutes from './routes';
import { globalRateLimiter } from './middleware/rateLimit.middleware';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // ---- Security & parsing middleware ----
  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(hpp());
  app.use(xssClean());
  app.use(globalRateLimiter);

  // ---- Request logging ----
  if (env.NODE_ENV !== 'test') {
    app.use(
      expressWinston.logger({
        winstonInstance: logger,
        meta: false,
        msg: 'HTTP {{req.method}} {{req.url}} {{res.statusCode}} {{res.responseTime}}ms',
        expressFormat: false,
        colorize: env.NODE_ENV === 'development',
        ignoreRoute: (req) => req.originalUrl === `${env.API_PREFIX}/health`,
      }),
    );
  }

  const publicDir = path.join(__dirname, '..', 'public');

  // ---- Static frontend ----
  app.use(express.static(publicDir));

  // ---- API docs ----
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));

  // ---- Routes ----
  app.use(env.API_PREFIX, apiRoutes);

  app.get('/', (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  // ---- Error handling ----
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
