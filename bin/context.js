'use strict';

const { createBackend } = require('../backend');
const channel = require('./channel');
const pkg = require('../package.json');

// The app exits with this to be started again from scratch (actions.restart).
const RESTART = 75;

// The app exits with this for bin/tuigram.js to run the upgrade it wrote to UPGRADE_FILE's path
// (actions.upgrade). The variable also says that bin/tuigram.js can: one from before
// this existed, still running a copy upgraded under it, would take 76 for a plain exit. Both are
// a contract between versions, as RESTART is, so neither may change.
const UPGRADE = 76;
const UPGRADE_FILE = 'TUIGRAM_UPGRADE_FILE';
// Set for the app when it is that new start, so it keeps the log of the run before.
const RESTARTED = 'TUIGRAM_RESTARTED';

// The sandbox's context, shared by bin/app.js and test/app.js (docs/decisions/0002).
const createContext = async ({ world, console, process, crashReport }) => {
  const tui = await import('@opentui/core');
  // uncommonjs's `npm` global only carries top-level package names, so the keymap's subpath
  // exports have to come in through the sandbox the way `tui` does.
  const Keymap = {
    host: await import('@opentui/keymap/opentui'),
    extras: await import('@opentui/keymap/extras'),
  };
  return {
    console,
    process,
    crashReport,
    world,
    tui,
    Keymap,
    createBackend,
    AbortController,
    Channel: channel,
    packageVersion: pkg.version,
    __restartExitCode: RESTART,
    __upgradeExitCode: UPGRADE,
    __upgradeFile: process.env[UPGRADE_FILE] ?? null,
  };
};

module.exports = { createContext, RESTART, RESTARTED, UPGRADE, UPGRADE_FILE };
