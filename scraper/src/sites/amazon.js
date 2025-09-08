import { load as loadCheerio } from 'cheerio';
import pino from 'pino';
import { withPage } from '../utils/browser.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export async function searchAmazon(query) {
  const url = `https://www.amazon.com/s?k=${encodeURIComponent(query)}`;
  const html = await withPage(async (page) => {
    await page.route('**/*', (route) => {
      const req = route.request();
      const type = req.resourceType();
      if (['image', 'font', 'media'].includes(type)) return route.abort();
      return route.continue();
    });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(1500);
    return await page.content();
  });
  const $ = loadCheerio(html);
  const items = [];
  $('div.s-result-item[data-asin]').slice(0, 10).each((_, el) => {
    const asin = $(el).attr('data-asin');
    const title = $(el).find('h2 a span').text().trim();
    const priceWhole = $(el).find('span.a-price > span.a-offscreen').first().text().trim();
    const ratingText = $(el).find('span.a-icon-alt').first().text().trim();
    const reviewsText = $(el).find('span[aria-label$="ratings"], span[aria-label$="rating"]').first().attr('aria-label') || '';
    const image = $(el).find('img.s-image').attr('src');
    const href = $(el).find('h2 a').attr('href');
    const url = href ? new URL(href, 'https://www.amazon.com').toString() : undefined;
    if (!title) return;
    items.push({
      site: 'amazon',
      productId: asin,
      title,
      price: parsePrice(priceWhole),
      rating: parseFloat((ratingText.match(/[0-9.]+/) || [])[0]) || undefined,
      reviews: parseInt((reviewsText.match(/[0-9,]+/) || [])[0]?.replace(/,/g, '')) || undefined,
      availability: undefined,
      image,
      url,
    });
  });
  logger.debug({ count: items.length }, 'amazon results');
  return items;
}

function parsePrice(text) {
  if (!text) return undefined;
  const m = String(text).replace(/[^0-9.]/g, '');
  const n = Number(m);
  return Number.isFinite(n) ? n : undefined;
}

