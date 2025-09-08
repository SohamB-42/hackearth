import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = process.env.DB_DIR || path.join(process.cwd(), 'data');
const dbPath = process.env.SQLITE_PATH || path.join(dataDir, 'app.db');

let dbInstance;

export function ensureDatabase() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!dbInstance) {
    dbInstance = new Database(dbPath);
    dbInstance.pragma('journal_mode = WAL');
    migrate(dbInstance);
  }
}

export function getDb() {
  if (!dbInstance) ensureDatabase();
  return dbInstance;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS searches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      query TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      search_id INTEGER NOT NULL,
      site TEXT NOT NULL,
      product_id TEXT,
      title TEXT,
      price REAL,
      rating REAL,
      reviews INTEGER,
      availability TEXT,
      image TEXT,
      url TEXT,
      raw_json TEXT,
      FOREIGN KEY (search_id) REFERENCES searches(id)
    );

    CREATE TABLE IF NOT EXISTS cache (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      items_json TEXT NOT NULL,
      total REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

export function getCache(key) {
  const row = getDb().prepare('SELECT value, expires_at FROM cache WHERE key = ?').get(key);
  if (!row) return null;
  if (Date.now() > row.expires_at) {
    try { getDb().prepare('DELETE FROM cache WHERE key = ?').run(key); } catch {}
    return null;
  }
  try {
    return JSON.parse(row.value);
  } catch {
    return null;
  }
}

export function setCache(key, value, ttlMs) {
  const expiresAt = Date.now() + ttlMs;
  const payload = JSON.stringify(value);
  getDb()
    .prepare(`
      INSERT INTO cache(key, value, expires_at) VALUES(?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, expires_at=excluded.expires_at
    `)
    .run(key, payload, expiresAt);
}

export function recordSearch(query, results) {
  const db = getDb();
  const tx = db.transaction(() => {
    const { lastInsertRowid } = db.prepare('INSERT INTO searches(query) VALUES(?)').run(query);
    const stmt = db.prepare(`
      INSERT INTO results(
        search_id, site, product_id, title, price, rating, reviews, availability, image, url, raw_json
      ) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of results) {
      stmt.run(
        lastInsertRowid,
        r.site || null,
        r.productId || null,
        r.title || null,
        typeof r.price === 'number' ? r.price : null,
        typeof r.rating === 'number' ? r.rating : null,
        typeof r.reviews === 'number' ? r.reviews : null,
        r.availability || null,
        r.image || null,
        r.url || null,
        JSON.stringify(r)
      );
    }
    return lastInsertRowid;
  });
  return tx();
}

export function createOrder(items) {
  const total = items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
  const { lastInsertRowid } = getDb()
    .prepare('INSERT INTO orders(items_json, total) VALUES(?, ?)')
    .run(JSON.stringify(items), total);
  return { id: Number(lastInsertRowid), total };
}

