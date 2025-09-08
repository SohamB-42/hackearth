import { load as loadCheerio } from 'cheerio';
import pino from 'pino';
import { withPage } from '../utils/browser.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export async function searchWalmart(query) {
  const url = `https://www.walmart.com/search?q=${encodeURIComponent(query)}`;
  const html = await withPage(async (page) => {
    await page.route('**/*', (route) => {
      const req = route.request();
      const type = req.resourceType();
      if (['font', 'media'].includes(type)) return route.abort();
      return route.continue();
    });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(1500);
    return await page.content();
  });
  const $ = loadCheerio(html);
  const items = [];
  $('[data-automation-id="productTile"]').slice(0, 10).each((_, el) => {
    const title = $(el).find('[data-automation-id="product-title"]').text().trim() || $(el).find('a[aria-label]').attr('aria-label');
    const priceText = $(el).find('[data-automation-id="product-price"] span').first().text().trim() || $(el).find('span[aria-hidden="true"]').first().text().trim();
    const ratingText = $(el).find('[data-automation-id="rating-count"]').first().text().trim();
    const image = $(el).find('img').first().attr('src');
    const href = $(el).find('a').first().attr('href');
    const url = href ? new URL(href, 'https://www.walmart.com').toString() : undefined;
    if (!title) return;
    items.push({
      site: 'walmart',
      productId: undefined,
      title,
      price: parsePrice(priceText),
      rating: parseFloat((ratingText.match(/[0-9.]+/) || [])[0]) || undefined,
      reviews: parseInt((ratingText.match(/\(([^)]+)\)/) || [])[1]?.replace(/[^0-9]/g, '')) || undefined,
      availability: undefined,
      image,
      url,
    });
  });
  logger.debug({ count: items.length }, 'walmart results');
  return items;
}

function parsePrice(text) {
  if (!text) return undefined;
  const m = String(text).replace(/[^0-9.]/g, '');
  const n = Number(m);
  return Number.isFinite(n) ? n : undefined;
}

