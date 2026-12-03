import Fastify, { type FastifyInstance } from 'fastify';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import cors from '@fastify/cors';
import { config } from './config.js';
import { checkDatabase, pool } from './db.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    bodyLimit: 1_048_576,
    trustProxy: false,
  });

  await app.register(helmet);
  await app.register(rateLimit, {
    max: 120,
    timeWindow: '1 minute',
  });

  if (config.corsOrigins.length > 0) {
    await app.register(cors, {
      origin: config.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    });
  }

  app.get('/health', async () => ({
    service: 'rajan-social-api',
    status: 'ok',
  }));

  app.get('/', async () => ({
    name: 'Rajan Social API',
    status: 'running',
    endpoints: {
      health: '/health',
      readiness: '/ready',
    },
    note: 'Backend foundation preview only. Authentication and social features are not enabled yet.',
  }));

  app.get('/ready', async (_request, reply) => {
    const databaseReady = await checkDatabase();
    if (!databaseReady) {
      return reply.code(503).send({ status: 'not_ready', database: 'unavailable' });
    }
    return { status: 'ready', database: 'ok' };
  });

  app.addHook('onClose', async () => {
    await pool.end();
  });

  return app;
}
