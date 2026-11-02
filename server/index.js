import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import connectDB from './db.js';
import syncRouter from './routes/sync.js';
import authRouter from './routes/auth.js';
import rateLimit from 'express-rate-limit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// The client and API are served from one origin; Vite proxies API calls in development.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }));

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/sync', syncRouter);

// Production static file serving and SPA fallback
const distPath = path.resolve(__dirname, '../dist');
if (process.env.NODE_ENV !== 'development' && fs.existsSync(distPath)) {
  app.use(express.static(distPath));

  app.get('*', (req, res) => {
    // If an unhandled /api route is requested, return 404 JSON instead of index.html
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'API endpoint not found' });
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Connect to DB gracefully and start the server
async function startServer() {
  if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
    throw new Error('Set JWT_SECRET to a random string of at least 32 characters before deployment.');
  }
  try {
    await connectDB();
  } catch (error) {
    console.warn('Initial database connection skipped:', error.message);
  }

  app.listen(PORT, () => {
    console.log(`Quick POS server running on port ${PORT}`);
  });
}

startServer();

export default app;
