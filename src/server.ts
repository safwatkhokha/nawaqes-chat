// ─── Server ─────────────────────────────────────────────────────────
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { wsManager } from './services/websocket.js';
import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chat.js';
import db from './database/index.js';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 7860;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.set('trust proxy', 1);

// ─── Static files (NO CACHE — always fresh) ────────────────────────
const uploadsDir = fs.existsSync('/data/uploads') ? '/data/uploads' : path.resolve('uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

app.use('/uploads', express.static(uploadsDir, {
  maxAge: '0',
  etag: false,
  lastModified: false,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  },
}));

// ─── API Routes ────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);

// ─── Health check ──────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), database: 'connected' });
});

// ─── Serve frontend (production) ───────────────────────────────────
const clientPath = path.resolve('dist', 'client');
const distPath = fs.existsSync(clientPath) ? clientPath : path.resolve('dist');

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath, {
    maxAge: '0',
    etag: false,
    lastModified: false,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    },
  }));

  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// ─── Init WebSocket ────────────────────────────────────────────────
app.locals.wsManager = wsManager;
wsManager.init(server);

server.listen(PORT, () => {
  console.log(`🚀 Nawaqes Chat running on port ${PORT}`);
  console.log(`📡 WebSocket: ws://localhost:${PORT}/ws`);
  console.log(`💾 Database: ${db.name}`);
});
