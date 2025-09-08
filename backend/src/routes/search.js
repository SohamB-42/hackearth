import express from 'express';
import pino from 'pino';
import { getCache, setCache, recordSearch } from '../db.js';
import { searchAllSites } from '@agentic/scraper';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export const searchRouter = express.Router();

searchRouter.get('/', async (req, res) => {
  const query = String(req.query.query || req.query.q || '').trim();
  if (!query) return res.status(400).json({ error: 'Missing query' });

  const cacheKey = `search:${query.toLowerCase()}`;
  const cached = getCache(cacheKey);
  if (cached) return res.json({ query, results: cached, cached: true });

  try {
    const results = await searchAllSites(query);
    recordSearch(query, results);
    setCache(cacheKey, results, 1000 * 60 * 60 * 6); // 6 hours
    res.json({ query, results, cached: false });
  } catch (err) {
    logger.error({ err }, 'Search failed');
    res.status(500).json({ error: 'Search failed', details: String(err?.message || err) });
  }
});

