import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import passport from 'passport';
import { config } from './config/index.js';
import { configurePassport } from './config/passport.js';
import apiRoutes from './routes/index.js';
import logger from './utils/logger.js';

const app = express();

// Configure Passport
configurePassport();

// Middleware
const allowedOrigins = config.frontendUrl.split(',').map((url) => url.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);

      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Request logging with duration tracking
app.use((req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();

  // Log when response finishes
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    logger.request(req.method, req.path, res.statusCode, duration, {
      userId: (req.user as any)?.id,
      organizationId: (req.user as any)?.organizationId,
      query: Object.keys(req.query).length > 0 ? req.query : undefined,
    });
  });

  next();
});

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Public routes
app.get('/api', (_req: Request, res: Response) => {
  res.json({ message: 'OnTheBoard API v1.0' });
});

// API routes with new structure (/auth, /backoffice, /app)
app.use('/api', apiRoutes);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  logger.error(
    'Unhandled error',
    {
      path: req.path,
      method: req.method,
      userId: (req.user as any)?.id,
      organizationId: (req.user as any)?.organizationId,
    },
    err
  );
  res.status(500).json({ error: err.message || 'Internal server error' });
});

export default app;
