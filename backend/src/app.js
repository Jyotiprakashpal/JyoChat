import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import { env } from './config/env.js';

export function createApp(io) {
  const app = express();
  app.use(cors({ origin: env.clientOrigins.includes('*') ? true : env.clientOrigins, credentials: true }));
  app.use(express.json({ limit: '12mb' }));
  app.use((req, _res, next) => { req.io = io; next(); });
  app.get('/health', (_req, res) => res.json({ ok: true, service: 'jyochat-api' }));
  app.use('/api/auth', authRoutes);
  app.use('/api', chatRoutes);
  app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ message: 'Internal server error' }); });
  return app;
}
