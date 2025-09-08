import express from 'express';
import pino from 'pino';
import { createAgent } from '@agentic/agent';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });
const sessions = new Map();

export const chatRouter = express.Router();

chatRouter.post('/', async (req, res) => {
  const { sessionId = 'default', message } = req.body || {};
  if (!message) return res.status(400).json({ error: 'Missing message' });
  try {
    let session = sessions.get(sessionId);
    if (!session) {
      session = { agent: createAgent(), history: [] };
      sessions.set(sessionId, session);
    }
    const reply = await session.agent.handleMessage(message, session.history);
    session.history.push({ role: 'user', content: message });
    session.history.push({ role: 'assistant', content: reply.text });
    res.json({ reply });
  } catch (err) {
    logger.error({ err }, 'Chat failed');
    res.status(500).json({ error: 'Chat failed', details: String(err?.message || err) });
  }
});

