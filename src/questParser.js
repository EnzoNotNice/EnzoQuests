'use strict';

const logger = require('./logger');

const QUEST_CDN = 'https://cdn.discordapp.com/';

const REWARD_TYPE_MAP = {
  1: 'In-Game Item',
  2: 'Collectible',
  3: 'Collectible',
  4: 'Orbs / Premium Currency',
  5: 'Skin',
  6: 'Badge',
};

const REWARD_TYPE_MAP_AR = {
  1: 'عنصر داخل اللعبة',
  2: 'قطعة تجميع',
  3: 'قطعة تجميع',
  4: 'عملات أوربس / عملة ممتازة',
  5: 'سكين / مظهر',
  6: 'شارة',
};

const TASK_LABEL_MAP = {
  WATCH_VIDEO: ' Watch video ',
  WATCH_VIDEO_ON_MOBILE: ' Watch video on mobile ',
  PLAY_GAME: ' Play the game',
  COMPLETE_TUTORIAL: ' Complete the tutorial',
  LINK_ACCOUNT: ' Link your account',
  REACH_LEVEL: ' Reach the required level',
  COMPLETE_QUEST: ' Complete in-game quest',
  PURCHASE_ITEM: ' Purchase an item',
  STREAM: ' Stream the game',
};

const TASK_LABEL_MAP_AR = {
  WATCH_VIDEO: ' شاهد الفيديو ',
  WATCH_VIDEO_ON_MOBILE: ' شاهد الفيديو على الجوال ',
  PLAY_GAME: ' العب اللعبة',
  COMPLETE_TUTORIAL: ' أكمل البرنامج التعليمي',
  LINK_ACCOUNT: ' اربط حسابك',
  REACH_LEVEL: ' صل إلى المستوى المطلوب',
  COMPLETE_QUEST: ' أكمل المهمة داخل اللعبة',
  PURCHASE_ITEM: ' شراء عنصر',
  STREAM: ' ابدأ بثاً للعبة',
};

function countryCodeToFlag(code) {
  if (!code || code.length !== 2) return '- ';
  return code.toUpperCase();
}

function resolveAgeBadge(ageLimit) {
  if (ageLimit == null) return null;
  const n = parseInt(ageLimit, 10);
  if (isNaN(n)) return null;
  if (n >= 18) return '18+';
  if (n <= 13) return '13-';
  return null;
}

function resolveCdnUrl(raw, fallback) {
  if (!raw) return fallback;
  if (raw.startsWith('http')) return raw;
  if (raw.startsWith('/')) return `https://cdn.discordapp.com${raw}`;
  return `${QUEST_CDN}${raw}`;
}

function parseTasks(raw, ageLimit, lang = 'ar') {
  const map = lang === 'ar' ? TASK_LABEL_MAP_AR : TASK_LABEL_MAP;
  const tasksObj = raw.task_config_v2?.tasks ?? raw.task_config?.tasks ?? {};
  const tasks = [];

  for (const [key, val] of Object.entries(tasksObj)) {
    const label = map[key]
      ?? val.messages?.video_title
      ?? key.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

    tasks.push({
      label,
      ageBadge: resolveAgeBadge(val.age_limit ?? val.ageLimit ?? ageLimit ?? null),
    });
  }

  if (tasks.length === 0) {
    tasks.push({
      label: lang === 'ar' ? 'أكمل متطلبات المهمة' : 'Complete the quest requirements',
      ageBadge: resolveAgeBadge(ageLimit)
    });
  }

  return tasks;
}

function parseRewards(raw, questName, fallbackImageUrl, lang = 'ar') {
  const map = lang === 'ar' ? REWARD_TYPE_MAP_AR : REWARD_TYPE_MAP;
  const rewardsList = raw.rewards_config?.rewards ?? [];

  if (rewardsList.length === 0) {
    return [{
      type: lang === 'ar' ? 'جائزة داخل اللعبة' : 'In-Game Reward',
      name: questName + (lang === 'ar' ? ' جائزة' : ' Reward'),
      quantity: 1,
      code: null,
      imageUrl: fallbackImageUrl,
    }];
  }

  return rewardsList.map(r => {
    const typeName = map[r.type] ?? `Type ${r.type}`;
    const name = r.messages?.name ?? r.messages?.name_with_article ?? typeName;
    const quantity = r.orb_quantity ?? r.premium_orb_quantity ?? r.quantity ?? 1;
    const code = r.code ?? r.sku_id ?? null;

    const assetPath = r.asset ?? null;
    const finalAsset = (assetPath && assetPath.endsWith('.mp4')) ? `${assetPath}?format=png` : assetPath;

    const imageUrl = resolveCdnUrl(
      finalAsset ?? raw.assets?.game_tile_light ?? raw.assets?.game_tile ?? null,
      fallbackImageUrl
    );

    return { type: typeName, name, quantity, code, imageUrl };
  });
}

function parseQuest(raw, lang = 'ar') {
  const id = String(raw.id ?? 'unknown');

  const name = raw.messages?.quest_name ?? raw.messages?.game_title ?? 'Unnamed Quest';
  const gameTitle = raw.messages?.game_title ?? name;
  const publisher = raw.messages?.game_publisher ?? raw.application?.name ?? 'Unknown';
  const program = raw.application?.name ?? 'Quest';

  const expiresAt = raw.expires_at ? new Date(raw.expires_at) : null;

  const bannerUrl = resolveCdnUrl(
    raw.assets?.hero ?? raw.assets?.quest_bar_hero ?? null,
    'https://i.imgur.com/8gMGvMa.png'
  );

  const thumbnailUrl = resolveCdnUrl(
    raw.assets?.game_tile_light ?? raw.assets?.logotype_light ?? raw.assets?.game_tile ?? null,
    'https://i.imgur.com/6TGxGqU.png'
  );

  const isGlobal = true;
  const country = null;
  const region = lang === 'ar' ? 'عالمي' : 'Global';
  const ageLimit = null;

  const tasks = parseTasks(raw, ageLimit, lang);
  const rewards = parseRewards(raw, name, thumbnailUrl, lang);

  if (process.env.DEBUG_PARSER === 'true') {
    logger.info('Parser', `Raw quest dump for ID ${id}:`);
    console.dir(raw, { depth: 5, colors: true });
  }

  return {
    id,
    name,
    title: gameTitle,
    publisher,
    program,
    bannerUrl,
    thumbnailUrl,
    expiresAt,
    country,
    isGlobal,
    region,
    ageLimit,
    tasks,
    rewards,
    _raw: raw,
  };
}

module.exports = { parseQuest, countryCodeToFlag, resolveAgeBadge };
