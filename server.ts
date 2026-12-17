import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { ENV } from './backend/config/env.ts';
import { getDb } from './backend/config/database.ts';
import { initChatWebSocket } from './backend/services/chatWsService.ts';
import authRoutes from './backend/routes/authRoutes.ts';
import listingsRoutes from './backend/routes/listingsRoutes.ts';
import favouritesRoutes from './backend/routes/favouritesRoutes.ts';
import requestsRoutes from './backend/routes/requestsRoutes.ts';
import reportsRoutes from './backend/routes/reportsRoutes.ts';
import adminRoutes from './backend/routes/adminRoutes.ts';

async function startServer() {
  // Initialize SQLite database and demo seed data on boot
  getDb();

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Ensure uploads directory exists and serve uploaded product images statically
  fs.mkdirSync(ENV.UPLOADS_DIR, { recursive: true });
  app.use('/uploads', express.static(ENV.UPLOADS_DIR));

  // Serve generated demo images consistently in both dev and production builds
  if (fs.existsSync(ENV.ASSETS_IMAGES_DIR)) {
    app.use('/src/assets/images', express.static(ENV.ASSETS_IMAGES_DIR));
  }

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'CampusLoop API' });
  });

  // Mount REST API routes
  app.use('/api', authRoutes);
  app.use('/api', listingsRoutes);
  app.use('/api', favouritesRoutes);
  app.use('/api', requestsRoutes);
  app.use('/api', reportsRoutes);
  app.use('/api', adminRoutes);

  // Express error handler (handles multer & unexpected errors cleanly)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err.message);
    res.status(400).json({ error: err.message || 'An unexpected server error occurred.' });
  });

  if (!ENV.IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  initChatWebSocket(httpServer);

  httpServer.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`CampusLoop full-stack server running on http://localhost:${ENV.PORT}`);
  });
}

startServer();
