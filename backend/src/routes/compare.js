import express from 'express';
import pino from 'pino';
import { searchAllSites } from '@agentic/scraper';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export const compareRouter = express.Router();

compareRouter.get('/', async (req, res) => {
  const title = String(req.query.title || req.query.q || req.query.productId || '').trim();
  if (!title) return res.status(400).json({ error: 'Missing title or productId' });
  try {
    const results = await searchAllSites(title);
    const normalized = normalizeAndGroup(results, title);
    res.json({ title, comparisons: normalized });
  } catch (err) {
    logger.error({ err }, 'Compare failed');
    res.status(500).json({ error: 'Compare failed', details: String(err?.message || err) });
  }
});

function normalizeAndGroup(results, title) {
  const keyStr = title.toLowerCase().replace(/\s+/g, ' ').trim();
  const near = (t) => t?.toLowerCase().includes(keyStr);
  const filtered = results.filter((r) => near(r.title));
  const bySite = {};
  for (const r of filtered) {
    if (!bySite[r.site]) bySite[r.site] = [];
    bySite[r.site].push(r);
  }
  const comparisons = Object.entries(bySite).map(([site, items]) => {
    const best = items.reduce((a, b) => (num(a.price) <= num(b.price) ? a : b));
    return { site, offer: best };
  });
  const sorted = comparisons.sort((a, b) => num(a.offer.price) - num(b.offer.price));
  return sorted;
}

function num(v) { return typeof v === 'number' ? v : Number(String(v).replace(/[^0-9.]/g, '')) || Infinity; }

