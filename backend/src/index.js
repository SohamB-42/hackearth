import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pino from 'pino';

import { ensureDatabase } from './db.js';
import { searchRouter } from './routes/search.js';
import { compareRouter } from './routes/compare.js';
import { checkoutRouter } from './routes/checkout.js';
import { chatRouter } from './routes/chat.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

ensureDatabase();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/search', searchRouter);
app.use('/compare', compareRouter);
app.use('/checkout', checkoutRouter);
app.use('/chat', chatRouter);

const port = Number(process.env.PORT || process.env.BACKEND_PORT || 3001);
app.listen(port, () => {
  logger.info({ port }, 'Backend listening');
});

export default app;

