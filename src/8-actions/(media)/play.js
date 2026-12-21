// The position in the bubble moves this often while it plays.
const POSITION_TICK_MS = 500;

/** @param {string} key @param {Playable} kind @param {string} file @param {() => void} onEnd */
const start = async (key, kind, file, onEnd) => {
  // A GIF has no sound: it needs no sound device, and plays where there is none.
  if (kind === 'gif') return ui.chat.playVideo(key, file, false, onEnd);
  if (kind === 'round') return ui.chat.playVideo(key, file, Speaker.hasDevice(), onEnd);
  if (kind === 'video') return ui.viewer.playVideo(file, Speaker.hasDevice(), onEnd);
  const sound = kind === 'opus' ? await Sound.opus(file) : await Sound.frames(file, kind);
  return Speaker.play(sound, onEnd);
};

/** @type {Actions['play']} */
async (key, media, kind) => {
  const current = store.player.playing;
  if (current !== null && current.key === key) {
    // Still on its way: the Enter that sent for it is all it takes.
    if (current.track === null) return;
    if (current.track.paused) await current.track.resume();
    else current.track.pause();
    return void actions.repaintPlayer();
  }
  actions.stopPlaying();
  /** @type {Playing} */
  const playing = { key, media, track: null };
  store.player.playing = playing;
  const cached = await Result.fromPromise(actions.cacheMedia(media));
  if (store.player.playing !== playing) return;
  if (!cached.ok) {
    store.player.playing = null;
    return void ui.errors.report(Locale.t('Could not open the media.'), cached.error);
  }
  const file = cached.unwrap();
  const onEnd = () => {
    if (store.player.playing === playing) actions.stopPlaying();
  };
  const started = await Result.fromPromise(start(key, kind, file, onEnd));
  if (store.player.playing !== playing) {
    if (started.ok) started.unwrap().stop();
    return;
  }
  // With no sound device to play it on, or a file it can't read, the system's player is the next
  // best.
  if (!started.ok) {
    store.player.playing = null;
    console.log('[player] playing in the app failed:', started.error);
    return void OS.open(file);
  }
  playing.track = started.unwrap();
  actions.repaintPlayer();
  const timer = node.timers.setInterval(() => {
    if (store.player.playing === playing) actions.repaintPlayer();
    else node.timers.clearInterval(timer);
  }, POSITION_TICK_MS);
  timer.unref();
};
