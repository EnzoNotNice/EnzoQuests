'use strict';

const {
  ContainerBuilder,
  TextDisplayBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MessageFlags,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  WebhookClient,
} = require('discord.js');

const { countryCodeToFlag } = require('./questParser');
const { t } = require('./i18n');
const logger = require('./logger');
const config = require('../config');
const store = require('./questStore');

const ASSETS = {
  badge18: 'https://cdn.discordapp.com/attachments/1361005740927619243/1489287697120886844/18.png?ex=69cfdec0&is=69ce8d40&hm=a9eb23bb6d3b76bb64f73a963dd20f16b22c0e4f54ced414bd475d78872f0288&',
  badge13: 'https://cdn.discordapp.com/attachments/1361005740927619243/1489311006088888470/13.png?ex=69cff475&is=69cea2f5&hm=d018ae74717521109116649dc6927feab665e0ffe9acc85c59fe210c1a9ab4cf&',
  worldwide: 'https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/72x72/1f1fa-1f1f3.png',
  orbs: 'https://cdn.discordapp.com/attachments/1361005740927619243/1489311013156425948/orbs.gif?ex=69cff477&is=69cea2f7&hm=ddbe24fbba2db005b31acb1538bba1e5b3d97e0d2b497da1941dd5309916f595&',
};

function formatExpiry(date) {
  if (!date) return t('expiry_none');
  return date.toUTCString().replace('GMT', 'UTC');
}

function ageBadgeText(badge) {
  if (badge === '18+') return ' [18+]';
  if (badge === '13-') return ' [13+]';
  return '';
}

function buildHeaderContainer(quest) {
  const titleText = new TextDisplayBuilder().setContent(t('quest_header', { name: quest.name }));
  const bannerGallery = new MediaGalleryBuilder().addItems(i => i.setURL(quest.bannerUrl));
  const divider = new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

  const metaSection = new SectionBuilder()
    .addTextDisplayComponents(tc => tc.setContent([
      t('meta_title', { title: quest.title }),
      t('meta_publisher', { publisher: quest.publisher }),
      t('meta_program', { program: quest.program }),
      t('meta_expires', { expiry: formatExpiry(quest.expiresAt) }),
    ].join('\n')))
    .setThumbnailAccessory(th => th.setURL(quest.thumbnailUrl));

  return new ContainerBuilder()
    .addTextDisplayComponents(() => titleText)
    .addMediaGalleryComponents(() => bannerGallery)
    .addSeparatorComponents(() => divider)
    .addSectionComponents(() => metaSection);
}

function buildConditionsContainer(quest) {
  const badgeImageUrl = (() => {
    if (quest.ageLimit != null) {
      const n = parseInt(quest.ageLimit, 10);
      if (n >= 18) return ASSETS.badge18;
      if (n <= 13) return ASSETS.badge13;
    }
    return ASSETS.worldwide;
  })();

  const regionText = quest.isGlobal ? t('worldwide') : (quest.country ? `${countryCodeToFlag(quest.country)} ${quest.region}` : quest.region);
  const ageText = quest.ageLimit == null ? t('all_ages') : (parseInt(quest.ageLimit, 10) >= 18 ? '18+' : '13+');

  const mainSection = new SectionBuilder()
    .addTextDisplayComponents(tc => tc.setContent(t('conditions_header')))
    .addTextDisplayComponents(tc => tc.setContent([
      t('region', { region: regionText }),
      t('age_requirement', { age: ageText }),
    ].join('\n')))
    .setThumbnailAccessory(th => th.setURL(badgeImageUrl));

  return new ContainerBuilder().addSectionComponents(() => mainSection);
}

function buildTasksContainer(quest) {
  const has18 = quest.tasks.some(task => task.ageBadge === '18+');
  const taskImageUrl = has18 ? ASSETS.badge18 : ASSETS.badge13;

  const taskLines = quest.tasks.map((task) => {
    const badge = ageBadgeText(task.ageBadge);
    return `- ${task.label}${badge}`;
  });

  const mainSection = new SectionBuilder()
    .addTextDisplayComponents(tc => tc.setContent(t('tasks_header')))
    .addTextDisplayComponents(tc => tc.setContent(taskLines.join('\n')))
    .setThumbnailAccessory(th => th.setURL(taskImageUrl));

  return new ContainerBuilder().addSectionComponents(() => mainSection);
}

function buildRewardsContainer(quest) {
  const hasOrbs = quest.rewards.some(r => r.type === 'Orbs / Premium Currency' || r.name.toLowerCase().includes('orb'));
  const headingImageUrl = hasOrbs ? ASSETS.orbs : (quest.rewards[0]?.imageUrl ?? ASSETS.worldwide);

  const rewardTextLines = quest.rewards.map(reward => [
    t('reward_type', { type: reward.type }),
    t('reward_name', { name: reward.name }),
    t('reward_quantity', { quantity: reward.quantity }),
    reward.code ? t('reward_code', { code: reward.code }) : null,
  ].filter(Boolean).join('\n')).join('\n\n');

  const mainSection = new SectionBuilder()
    .addTextDisplayComponents(tc => tc.setContent(t('rewards_header')))
    .addTextDisplayComponents(tc => tc.setContent(rewardTextLines))
    .setThumbnailAccessory(th => th.setURL(headingImageUrl));

  return new ContainerBuilder().addSectionComponents(() => mainSection);
}

async function sendQuestNotification(client, quest) {
  const pingTarget = store.getSetting('ping_target', '@everyone');
  const pingText = t('new_quest_ping', { target: pingTarget });

  const c1 = buildHeaderContainer(quest);
  const c2 = buildConditionsContainer(quest);
  const c3 = buildTasksContainer(quest);
  const c4 = buildRewardsContainer(quest);

  const btnRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel(t('view_quest'))
      .setStyle(ButtonStyle.Link)
      .setURL(`https://discord.com/quests/${quest.id}`)
  );

  const payload = {
    components: [c1, c2, c3, c4, btnRow],
    flags: MessageFlags.IsComponentsV2,
  };

  try {
    const channel = await client.channels.fetch(config.channelId).catch(() => null);
    if (channel?.isTextBased()) {
      await channel.send({ content: pingText });
      await channel.send(payload);
      logger.quest('Notifier', `Primary channel notification sent.`);
    }
  } catch (err) {
    logger.error('Notifier', `Primary channel fail: ${err.message}`);
  }

  const webhooks = store.getWebhooks();
  for (const hook of webhooks) {
    try {
      const hookClient = new WebhookClient({ url: hook.url });
      await hookClient.send({ content: pingText });
      await hookClient.send(payload);
      logger.quest('Notifier', `Webhook broadcast sent: ${hook.name}`);
    } catch (err) {
      logger.error('Notifier', `Webhook fail [${hook.name}]: ${err.message}`);
    }
  }

  client.emit('newQuestDetected', quest);
}

module.exports = { sendQuestNotification };
