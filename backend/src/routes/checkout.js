import express from 'express';
import pino from 'pino';
import { createOrder } from '../db.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export const checkoutRouter = express.Router();

checkoutRouter.post('/', (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0) return res.status(400).json({ error: 'No items provided' });
  try {
    const order = createOrder(items);
    res.json({ ok: true, order });
  } catch (err) {
    logger.error({ err }, 'Checkout failed');
    res.status(500).json({ error: 'Checkout failed', details: String(err?.message || err) });
  }
});

