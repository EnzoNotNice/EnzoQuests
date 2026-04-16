'use strict';

const { EmbedBuilder } = require('discord.js');
const { t } = require('./i18n');
const logger = require('./logger');
const config = require('../config');

async function sendTokenAlert(client) {
  try {
    const channel = await client.channels.fetch(config.channelId).catch(() => null);
    if (!channel || !channel.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setTitle(`- ${t('token_alert_title')}`)
      .setColor(0xFF0000)
      .setDescription(t('token_alert_body'))
      .setTimestamp();

    await channel.send({ 
      content: '||@everyone|| - **CRITICAL ALERT**',
      embeds: [embed] 
    });
    
    logger.warn('Alert', 'Critical token alert sent to Discord.');
  } catch (err) {
    logger.error('Alert', `Failed to send alert: ${err.message}`);
  }
}

module.exports = { sendTokenAlert };
