'use strict';

const Database = require('better-sqlite3');
const path     = require('path');
const fs       = require('fs');
const logger   = require('./logger');
const config   = require('../config');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const dbPath = path.join(DATA_DIR, 'enzoquests.sqlite');
const db     = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS quests (
    id TEXT PRIMARY KEY,
    name TEXT,
    data JSON,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS stats (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS webhooks (
    url TEXT PRIMARY KEY,
    name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS tokens (
    token TEXT PRIMARY KEY,
    label TEXT,
    failed INTEGER DEFAULT 0,
    last_used_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const stmtStats = db.prepare('INSERT OR IGNORE INTO stats (key, value) VALUES (?, ?)');
stmtStats.run('total_quests_found', '0');
stmtStats.run('last_poll_time', 'Never');

const stmtSettings = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
stmtSettings.run('ping_target', '@everyone');
stmtSettings.run('ping_enabled', 'true');

const tokenCount = db.prepare('SELECT COUNT(*) as count FROM tokens').get().count;
if (tokenCount === 0 && config.selfToken) {
  db.prepare('INSERT INTO tokens (token, label) VALUES (?, ?)').run(config.selfToken, 'Initial Account');
  logger.info('Database', 'Migrated initial token from config to database.');
}

module.exports = db;
