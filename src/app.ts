import express from 'express';
import cors from 'cors';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import dotenv from 'dotenv';
import { tracingMiddleware } from './middleware/tracing';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';
import { sendSuccess } from './utils/responseHelper';
import { swaggerSpec } from './config/swagger';
import authRoutes from './routes/auth';
import meetingRoutes from './routes/meetings';
import actionItemRoutes from './routes/actionItems';

dotenv.config();

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(tracingMiddleware);
app.use(requestLogger);

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service is up
 */
app.get('/health', (_req, res) => {
  res.json({ status: 'UP' });
});

/**
 * @swagger
 * /api/evaluation:
 *   get:
 *     summary: Evaluation metadata endpoint
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Evaluation information
 */
app.get('/api/evaluation', (_req, res) => {
  sendSuccess(res, res.locals.traceId, {
    candidateName: process.env.CANDIDATE_NAME || 'Your Name',
    email: process.env.CANDIDATE_EMAIL || 'your@email.com',
    repositoryUrl: process.env.REPOSITORY_URL || 'https://github.com/your-username/meeting-intelligence-service',
    deployedUrl: process.env.DEPLOYED_URL || 'https://your-app.example.com',
    externalIntegration: 'Resend Email',
    features: [
      'JWT Authentication (register/login)',
      'Meeting CRUD with transcript storage',
      'AI-powered meeting analysis via Groq with citation grounding',
      'Citation validation enforcement on all AI insights',
      'Action item management with status tracking',
      'Overdue action item detection',
      'Scheduled email reminders via Resend (node-cron)',
      '24-hour reminder deduplication',
      'Unified response format with trace IDs',
      'Structured logging with pino',
      'Zod input validation',
      'Global error handler',
      'Swagger/OpenAPI documentation',
    ],
  });
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth', authRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/action-items', actionItemRoutes);

const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

app.get('/', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.use('/api', (_req, res) => {
  const traceId = res.locals.traceId as string;
  res.status(404).json({
    traceId,
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  });
});

app.use(errorHandler);

export default app;
