'use strict';

const { EmbedBuilder, MessageFlags } = require('discord.js');
const { t } = require('./i18n');
const store = require('./questStore');
const poller = require('./questPoller');
const { parseQuest } = require('./questParser');
const { sendQuestNotification } = require('./questNotifier');

async function handleStatus(interaction) {
  const stats = store.getStats();
  const tokens = store.getTokens(true);
  const uptime = Math.floor(process.uptime());
  const hours = Math.floor(uptime / 3600);
  const minutes = Math.floor((uptime % 3600) / 60);
  const seconds = uptime % 60;
  const uptimeStr = `${hours}h ${minutes}m ${seconds}s`;

  const embed = new EmbedBuilder()
    .setTitle(t('status_title'))
    .setColor(0x00FF00)
    .addFields(
      { name: 'Health', value: t('status_health'), inline: true },
      { name: 'Uptime', value: t('status_uptime', { uptime: uptimeStr }), inline: true },
      { name: 'Total Quests', value: t('status_total_quests', { count: stats.total_quests_found || 0 }), inline: true },
      { name: 'Active Tokens', value: t('status_active_tokens', { count: tokens.length }), inline: true },
      { name: 'Last Poll', value: t('status_last_poll', { lastPoll: stats.last_poll_time || 'Never' }) }
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
}

async function handleLastQuests(interaction) {
  const recent = store.getRecentQuests(5);
  if (recent.length === 0) {
    return interaction.reply({ content: t('no_quests_found'), flags: [MessageFlags.Ephemeral] });
  }

  const lines = recent.map((q, i) => {
    const name = q.name || q.messages?.quest_name || 'Quest';
    const pub  = q.publisher || q.messages?.game_publisher || 'Discord';
    return `${i + 1}. **${name}** (${pub}) - ID: \`${q.id}\``;
  });

  const embed = new EmbedBuilder()
    .setTitle(t('last_quests_title'))
    .setColor(0x5865F2)
    .setDescription(lines.join('\n'))
    .setTimestamp();

  await interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
}

async function handleCheckNow(interaction) {
  await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
  try {
    await poller.pollOnce(interaction.client, false);
    await interaction.editReply({ content: t('check_finished', { count: '?' }) });
  } catch (err) {
    await interaction.editReply({ content: `- Error: ${err.message}` });
  }
}

async function handleTestQuest(interaction) {
  const questId = interaction.options.getString('quest_id') || '1487114101732802560';
  await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

  try {
    const tokens = store.getTokens(true);
    if (tokens.length === 0) return interaction.editReply({ content: '❌ No active tokens.' });
    
    const token = tokens[0].token;
    let raw = await poller.fetchQuestDetail(token, questId);
    if (!raw) {
      const list = await poller.fetchCurrentQuests(token);
      raw = list.find(q => String(q.id ?? q.quest_id ?? q.config?.quest_id ?? '') === String(questId));
    }

    if (!raw) {
       return interaction.editReply({ content: `- ${t('quest_not_found')} (\`${questId}\`)` });
    }

    const quest = parseQuest(raw);
    await sendQuestNotification(interaction.client, quest);
    await interaction.editReply({ content: `- ${t('notification_sent')}` });
  } catch (err) {
    await interaction.editReply({ content: `- Error: ${err.message}` });
  }
}

async function handleWebhookAdd(interaction) {
  const url = interaction.options.getString('url');
  const name = interaction.options.getString('name') || 'Unnamed Webhook';
  
  if (!url.startsWith('https://discord.com/api/webhooks/')) {
    return interaction.reply({ content: '- Invalid Discord Webhook URL.', flags: [MessageFlags.Ephemeral] });
  }

  store.addWebhook(url, name);
  await interaction.reply({ content: t('webhook_added', { name }), flags: [MessageFlags.Ephemeral] });
}

async function handleWebhookList(interaction) {
  const hooks = store.getWebhooks();
  if (hooks.length === 0) {
    return interaction.reply({ content: t('webhook_empty'), flags: [MessageFlags.Ephemeral] });
  }

  const list = hooks.map((h, i) => `${i + 1}. **${h.name}** - \`${h.url.substring(0, 40)}...\``).join('\n');
  const embed = new EmbedBuilder()
    .setTitle(t('webhook_list_title'))
    .setDescription(list)
    .setColor(0x5865F2);

  await interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
}

async function handleWebhookRemove(interaction) {
  const url = interaction.options.getString('url');
  store.removeWebhook(url);
  await interaction.reply({ content: t('webhook_removed'), flags: [MessageFlags.Ephemeral] });
}

async function handleSettingsPing(interaction) {
  const target = interaction.options.getString('target');
  store.setSetting('ping_target', target);
  await interaction.reply({ 
    content: t('settings_updated', { key: t('ping_target_label'), value: target }), 
    flags: [MessageFlags.Ephemeral] 
  });
}

async function handleTokenAdd(interaction) {
  const token = interaction.options.getString('token');
  const label = interaction.options.getString('label') || 'Unnamed Account';
  store.addSelfToken(token, label);
  await interaction.reply({ content: t('token_added', { label }), flags: [MessageFlags.Ephemeral] });
}

async function handleTokenList(interaction) {
  const tokens = store.getTokens(false);
  if (tokens.length === 0) {
    return interaction.reply({ content: t('token_empty'), flags: [MessageFlags.Ephemeral] });
  }

  const list = tokens.map((tk, i) => {
    const status = tk.failed ? t('token_status_failed') : t('token_status_active');
    return `${i + 1}. **${tk.label}** - \`${tk.token.substring(0, 20)}...\` [${status}]`;
  }).join('\n');

  const embed = new EmbedBuilder()
    .setTitle(t('token_list_title'))
    .setDescription(list)
    .setColor(0x5865F2);

  await interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
}

async function handleTokenRemove(interaction) {
  const token = interaction.options.getString('token');
  store.removeSelfToken(token);
  await interaction.reply({ content: t('token_removed'), flags: [MessageFlags.Ephemeral] });
}

module.exports = {
  handleStatus,
  handleLastQuests,
  handleCheckNow,
  handleTestQuest,
  handleWebhookAdd,
  handleWebhookList,
  handleWebhookRemove,
  handleSettingsPing,
  handleTokenAdd,
  handleTokenList,
  handleTokenRemove
};
