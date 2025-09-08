import { load as loadCheerio } from 'cheerio';
import pino from 'pino';
import { withPage } from '../utils/browser.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export async function searchFlipkart(query) {
  const url = `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;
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
  $('div[data-id]').slice(0, 10).each((_, el) => {
    const productId = $(el).attr('data-id');
    const title = $(el).find('a[title], a.s1Q9rs, a.IRpwTa').first().attr('title') || $(el).find('a.s1Q9rs, a.IRpwTa').first().text().trim();
    const priceText = $(el).find('div._30jeq3._1_WHN1, div._30jeq3').first().text().trim();
    const ratingText = $(el).find('div._3LWZlK').first().text().trim();
    const reviewsText = $(el).find('span._2_R_DZ span span').last().text().trim();
    const href = $(el).find('a').first().attr('href');
    const url = href ? new URL(href, 'https://www.flipkart.com').toString() : undefined;
    if (!title) return;
    items.push({
      site: 'flipkart',
      productId,
      title,
      price: parsePrice(priceText),
      rating: parseFloat((ratingText.match(/[0-9.]+/) || [])[0]) || undefined,
      reviews: parseInt((reviewsText.match(/[0-9,]+/) || [])[0]?.replace(/,/g, '')) || undefined,
      availability: undefined,
      image: undefined,
      url,
    });
  });
  logger.debug({ count: items.length }, 'flipkart results');
  return items;
}

function parsePrice(text) {
  if (!text) return undefined;
  const m = String(text).replace(/[^0-9.]/g, '');
  const n = Number(m);
  return Number.isFinite(n) ? n : undefined;
}

