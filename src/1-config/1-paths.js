// Everything tuigram writes lives under XDG directories, never the cwd.
// From the environment first, like the XDG variables below, so a test world can move it.
const home = process.env.HOME || node.os.homedir();
/**
 * @param {string} variable
 * @param {string[]} fallback
 */
const xdg = (variable, ...fallback) =>
  node.path.join(process.env[variable] || node.path.join(home, ...fallback), 'tuigram');

const configDir = xdg('XDG_CONFIG_HOME', '.config');
const dataDir = xdg('XDG_DATA_HOME', '.local', 'share');
const stateDir = xdg('XDG_STATE_HOME', '.local', 'state');
const cacheDir = xdg('XDG_CACHE_HOME', '.cache');

// 0700: an api_hash and a live session live here.
for (const dir of [configDir, dataDir]) node.fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
// 0755: cached thumbnails/media aren't secrets, unlike the two above.
node.fs.mkdirSync(cacheDir, { recursive: true, mode: 0o755 });

({
  home,
  config: configDir,
  data: dataDir,
  state: stateDir,
  cache: cacheDir,
  settings: node.path.join(configDir, 'config.json'),
  settingsBackup: node.path.join(configDir, 'config.json.bak'),
  settingsSeed: node.path.join(configDir, 'config.json.seed'),
  uiState: node.path.join(stateDir, 'ui.json'),
  credentials: node.path.join(configDir, 'credentials.json'),
  // better-sqlite3 also creates `-wal` / `-shm` siblings next to this file.
  session: node.path.join(dataDir, 'session.db'),
  // The glyphs set by hand, by chat id: they belong to the account, like the session.
  emojis: node.path.join(dataDir, 'emojis.json'),
  log: process.env.TUIGRAM_LOG || node.path.join(stateDir, 'tuigram.log'),
});
