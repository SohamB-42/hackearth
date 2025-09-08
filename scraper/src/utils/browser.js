import { chromium } from 'playwright';
import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

let browserSingleton;

export async function getBrowser() {
  if (browserSingleton) return browserSingleton;
  browserSingleton = await chromium.launch({ headless: true });
  return browserSingleton;
}

export async function withPage(fn) {
  const browser = await getBrowser();
  const context = await browser.newContext({
    userAgent: process.env.SCRAPER_UA || 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
    viewport: { width: 1366, height: 900 },
  });
  const page = await context.newPage();
  try {
    return await fn(page);
  } catch (err) {
    logger.error({ err }, 'withPage failed');
    throw err;
  } finally {
    await context.close();
  }
}

