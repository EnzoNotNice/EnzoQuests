'use strict';

const RESET  = '\x1b[0m';
const BOLD   = '\x1b[1m';
const GREY   = '\x1b[90m';
const CYAN   = '\x1b[36m';
const YELLOW = '\x1b[33m';
const RED    = '\x1b[31m';
const GREEN  = '\x1b[32m';
const PURPLE = '\x1b[35m';

function timestamp() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  return `${GREY}[${h}:${m}:${s}]${RESET}`;
}

const logger = {
  info(tag, msg) {
    console.log(`${timestamp()} ${CYAN}${BOLD}[${tag}]${RESET} ${msg}`);
  },

  warn(tag, msg) {
    console.warn(`${timestamp()} ${YELLOW}${BOLD}[${tag}]${RESET} ${YELLOW}${msg}${RESET}`);
  },

  error(tag, msg) {
    const text = msg instanceof Error ? msg.stack ?? msg.message : msg;
    console.error(`${timestamp()} ${RED}${BOLD}[${tag}]${RESET} ${RED}${text}${RESET}`);
  },

  quest(tag, msg) {
    console.log(`${timestamp()} ${GREEN}${BOLD}[${tag}]${RESET} ${GREEN}${msg}${RESET}`);
  },

  signal(tag, msg) {
    console.log(`${timestamp()} ${PURPLE}${BOLD}[${tag}]${RESET} ${PURPLE}${msg}${RESET}`);
  },
};

module.exports = logger;
