'use strict';

const path = require('node:path');
const { loadTree } = require('@leonid-shutov/uncommonjs');

const rootDir = path.resolve(__dirname, '..');

/**
 * Telegram for one account, for any program that shows it: signing in, and everything asked of
 * Telegram or told by it. backend/src/ is a tree of its own, so its files see what is passed in here
 * and nothing of the program around them (docs/decisions/0003).
 * @type {import('./types/backend').CreateBackend}
 */
const createBackend = async ({ world, config, console }) => {
  // A copy: signing in on another app key changes `config.credentials`.
  const sandbox = { world, config: { ...config }, console, AbortController };
  const { account, messenger } = await loadTree(sandbox, { rootDir, treePath: 'backend/src' });
  return { account, messenger };
};

module.exports = { createBackend };
