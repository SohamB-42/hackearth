import 'dotenv/config';
import { ChatOpenAI } from '@langchain/openai';
import { z } from 'zod';
import pino from 'pino';
import { searchAllSites } from '@agentic/scraper';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export function createAgent() {
  const model = new ChatOpenAI({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini' });
  return {
    async handleMessage(message: string, history: Array<{ role: string; content: string }>) {
      const lower = message.toLowerCase();
      if (lower.startsWith('search ') || lower.includes('find') || lower.includes('look for')) {
        const query = extractQuery(lower);
        const results = await searchAllSites(query);
        const best = pickBestDeal(results);
        const reply = `I searched for "${query}". Best deal: ${best?.title || 'N/A'} at $${best?.price ?? '—'} (${best?.site || '—'}). Want a comparison table?`;
        return { text: reply, results };
      }
      return { text: 'Ask me to search for a product (e.g., "search iPhone 15 128GB").' };
    },
  };
}

function extractQuery(text: string): string {
  const afterSearch = text.split('search').pop()?.trim();
  return (afterSearch && afterSearch.length > 0 ? afterSearch : text).trim();
}

function pickBestDeal(items: Array<any>) {
  return items
    .filter((i) => typeof i.price === 'number')
    .sort((a, b) => (a.price as number) - (b.price as number))[0];
}

export type Agent = ReturnType<typeof createAgent>;

