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

// The user's Downloads folder, where a saved file goes. On Linux user-dirs.dirs names it, often
// translated (~/Загрузки), as "$HOME/…" or an absolute path; ~/Downloads everywhere else.
const downloadsDir = () => {
  if (process.env.XDG_DOWNLOAD_DIR) return process.env.XDG_DOWNLOAD_DIR;
  const userDirs = node.path.join(process.env.XDG_CONFIG_HOME || node.path.join(home, '.config'), 'user-dirs.dirs');
  const read = Result.from(() => node.fs.readFileSync(userDirs, 'utf8'));
  const named = read.ok ? read.unwrap().match(/^XDG_DOWNLOAD_DIR="(.+)"$/mu)?.[1] : undefined;
  const dir = named?.replace(/^\$HOME(?=\/|$)/u, home);
  // "$HOME" alone is how user-dirs.dirs turns the folder off: never save into the bare home.
  return dir && node.path.isAbsolute(dir) && node.path.resolve(dir) !== node.path.resolve(home)
    ? dir
    : node.path.join(home, 'Downloads');
};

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
  downloads: downloadsDir(),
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
