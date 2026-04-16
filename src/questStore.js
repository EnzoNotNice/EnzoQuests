'use strict';

const db = require('./database');
const logger = require('./logger');

function hasSeenQuest(id) {
  const row = db.prepare('SELECT id FROM quests WHERE id = ?').get(String(id));
  return !!row;
}

function markQuestSeen(id, questData = {}) {
  try {
    db.prepare(`
      INSERT OR IGNORE INTO quests (id, name, data)
      VALUES (?, ?, ?)
    `).run(String(id), questData.name || 'Unknown', JSON.stringify(questData));

    db.prepare("UPDATE stats SET value = (SELECT COUNT(*) FROM quests) WHERE key = 'total_quests_found'").run();
    db.prepare("UPDATE stats SET value = ? WHERE key = 'last_poll_time'").run(new Date().toISOString());
  } catch (err) {
    logger.error('Store', `Failed to mark quest ${id} as seen: ${err.message}`);
  }
}

function getRecentQuests(limit = 5) {
  const rows = db.prepare('SELECT data FROM quests ORDER BY created_at DESC LIMIT ?').all(limit);
  return rows.map(r => JSON.parse(r.data));
}

function getStats() {
  const rows = db.prepare('SELECT key, value FROM stats').all();
  return rows.reduce((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});
}

function addWebhook(url, name = 'Default') {
  db.prepare('INSERT OR REPLACE INTO webhooks (url, name) VALUES (?, ?)').run(url, name);
  logger.info('Store', `Webhook added: ${name} (${url.substring(0, 30)}...)`);
}

function removeWebhook(url) {
  db.prepare('DELETE FROM webhooks WHERE url = ?').run(url);
  logger.info('Store', `Webhook removed: ${url.substring(0, 30)}...`);
}

function getWebhooks() {
  return db.prepare('SELECT name, url FROM webhooks').all();
}

function setSetting(key, value) {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, String(value));
  logger.info('Store', `Setting updated: ${key} = ${value}`);
}

function getSetting(key, defaultValue = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : defaultValue;
}

function addSelfToken(token, label = 'Unnamed Account') {
  db.prepare('INSERT OR REPLACE INTO tokens (token, label, failed) VALUES (?, ?, 0)').run(token, label);
  logger.info('Store', `Token added: ${label} (${token.substring(0, 15)}...)`);
}

function removeSelfToken(token) {
  db.prepare('DELETE FROM tokens WHERE token = ?').run(token);
  logger.info('Store', `Token removed: ${token.substring(0, 15)}...`);
}

function getTokens(onlyActive = true) {
  if (onlyActive) {
    return db.prepare('SELECT * FROM tokens WHERE failed = 0').all();
  }
  return db.prepare('SELECT * FROM tokens').all();
}

function markTokenStatus(token, isFailed) {
  db.prepare('UPDATE tokens SET failed = ?, last_used_at = CURRENT_TIMESTAMP WHERE token = ?')
    .run(isFailed ? 1 : 0, token);
}

module.exports = {
  hasSeenQuest,
  markQuestSeen,
  getRecentQuests,
  getStats,
  addWebhook,
  removeWebhook,
  getWebhooks,
  setSetting,
  getSetting,
  addSelfToken,
  removeSelfToken,
  getTokens,
  markTokenStatus,
};
