'use strict';

const axios = require('axios');
const config = require('../config');

const discordApi = axios.create({
  baseURL: config.discordApiBase,
  headers: {
    'User-Agent':    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Content-Type':  'application/json',
    'Accept':        'application/json',
    'X-Super-Properties': Buffer.from(JSON.stringify({
      os: 'Windows',
      browser: 'Chrome',
      device: '',
      system_locale: 'en-US',
      browser_version: '124.0.0.0',
      os_version: '10',
      referrer: '',
      referring_domain: '',
      release_channel: 'stable',
      client_build_number: 9999999,
    })).toString('base64'),
  },
  timeout: 15_000,
});
    
module.exports = discordApi;
