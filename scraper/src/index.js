import 'dotenv/config';
import pino from 'pino';
import PQueue from 'p-queue';
import Bottleneck from 'bottleneck';
import { searchAmazon } from './sites/amazon.js';
import { searchFlipkart } from './sites/flipkart.js';
import { searchWalmart } from './sites/walmart.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const limiter = new Bottleneck({ minTime: Number(process.env.SCRAPE_MIN_TIME_MS || 750) });
const queue = new PQueue({ concurrency: Number(process.env.SCRAPE_CONCURRENCY || 2) });

export async function searchAllSites(query) {
  const tasks = [
    () => limiter.schedule(() => searchAmazon(query).catch(err => (logger.warn({ err }, 'amazon failed'), []))),
    () => limiter.schedule(() => searchFlipkart(query).catch(err => (logger.warn({ err }, 'flipkart failed'), []))),
    () => limiter.schedule(() => searchWalmart(query).catch(err => (logger.warn({ err }, 'walmart failed'), []))),
  ];
  const results = await Promise.all(tasks.map((t) => queue.add(t)));
  return results.flat();
}

export { searchAmazon, searchFlipkart, searchWalmart };

