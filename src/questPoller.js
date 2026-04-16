'use strict';

const logger  = require('./logger');
const config  = require('../config');
const store   = require('./questStore');
const discordApi = require('./api');
const { parseQuest }        = require('./questParser');
const { sendQuestNotification } = require('./questNotifier');
const { sendTokenAlert }        = require('./alertManager');

async function fetchCurrentQuests(token) {
  const response = await discordApi.get(config.endpoints.currentQuests, {
    headers: { 'Authorization': token }
  });
  const data = response.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.quests)) return data.quests;
  if (Array.isArray(data?.data)) return data.data;
  if (data && typeof data === 'object') return [data];
  return [];
}

async function fetchQuestDetail(token, questId) {
  try {
    const response = await discordApi.get(config.endpoints.questDetail(questId), {
      headers: { 'Authorization': token }
    });
    return response.data ?? null;
  } catch (err) {
    logger.warn('Poller', `Could not fetch detail for quest ${questId}: ${err.message}`);
    return null;
  }
}

let isPolling = false;

async function pollOnce(client, isStartup = false) {
  if (isPolling) return;
  isPolling = true;

  try {
    const tokens = store.getTokens(true);
    if (tokens.length === 0) {
      logger.error('Poller', 'No active self-tokens found in database. Polling skipped.');
      return;
    }

    if (!isStartup) logger.info('Poller', `🔍 Checking for new quests using ${tokens.length} account(s)...`);

    let totalNewCount = 0;

    for (const { token, label } of tokens) {
      let rawQuests;
      try {
        rawQuests = await fetchCurrentQuests(token);
        store.markTokenStatus(token, false);
      } catch (err) {
        if (err.response?.status === 401) {
          logger.error('Poller', `❌ Token failed for [${label}]: 401 Unauthorized.`);
          store.markTokenStatus(token, true);
          await sendTokenAlert(client);
        } else if (err.response?.status === 429) {
          logger.warn('Poller', `⚠️ Rate limited on account [${label}].`);
        } else {
          logger.error('Poller', `Error on account [${label}]: ${err.message}`);
        }
        continue;
      }

      for (const raw of rawQuests) {
        const questId = String(
          raw.id ?? raw.quest_id ?? raw.config?.quest_id ?? raw.config?.id ?? 'unknown'
        );

        if (questId === 'unknown' || store.hasSeenQuest(questId)) continue;

        logger.quest('Poller', `${isStartup ? '📝' : '🆕'} ${isStartup ? 'Initial' : 'New'} quest detected via [${label}]: ID ${questId}`);
        
        const detail = await fetchQuestDetail(token, questId);
        const enriched = detail ?? raw;

        let quest;
        try {
          quest = parseQuest(enriched);
        } catch (parseErr) {
          logger.error('Poller', `Failed to parse quest ${questId}: ${parseErr.message}`);
          continue;
        }

        store.markQuestSeen(questId, quest);

        if (!isStartup) {
          totalNewCount++;
          await sendQuestNotification(client, quest);
          await new Promise(r => setTimeout(r, 2000));
        }
      }
    }

    if (!isStartup && totalNewCount > 0) {
      logger.quest('Poller', `✅ Sent ${totalNewCount} new quest notification(s).`);
    } else if (!isStartup) {
      logger.info('Poller', '✔️ All quests already seen across all accounts.');
    }
  } finally {
    isPolling = false;
  }
}

function scheduleNext(client) {
  const baseInterval = config.checkInterval;
  const jitterOffset = Math.random() * (baseInterval * 0.5);
  const finalDelay = (baseInterval + jitterOffset) * 1000;

  setTimeout(async () => {
    try {
      await pollOnce(client);
    } catch (err) {
      logger.error('Poller', `Poll loop error: ${err.message}`);
    }
    scheduleNext(client);
  }, finalDelay);

  if (process.env.DEBUG_POLLER === 'true') {
     logger.info('Poller', `Scheduled next check in ${Math.round(finalDelay / 1000)}s`);
  }
}

function startPoller(client) {
  logger.info('Poller', `⏱️ Tracker started with Anti-Ban Jitter. Base interval: ${config.checkInterval}s`);
  
  pollOnce(client, true)
    .then(() => scheduleNext(client))
    .catch(err => {
      logger.error('Poller', `Startup poll error: ${err.message}`);
      scheduleNext(client);
    });
}

module.exports = { startPoller, pollOnce, fetchQuestDetail, fetchCurrentQuests };
