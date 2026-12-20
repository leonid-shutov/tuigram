// The position in the bubble moves this often while it plays.
const POSITION_TICK_MS = 500;

/** @type {Actions['playSound']} */
async (key, media, format) => {
  const current = store.player.sound;
  if (current !== null && current.key === key) {
    // Still on its way: the Enter that sent for it is all it takes.
    if (current.track === null) return;
    if (current.track.paused) await current.track.resume();
    else current.track.pause();
    return void actions.repaintPlayer();
  }
  actions.stopSound();
  /** @type {PlayedSound} */
  const played = { key, media, track: null };
  store.player.sound = played;
  const cached = await Result.fromPromise(actions.cacheMedia(media));
  if (store.player.sound !== played) return;
  if (!cached.ok) {
    store.player.sound = null;
    return void ui.errors.report(Locale.t('Could not open the media.'), cached.error);
  }
  const file = cached.unwrap();
  const onEnd = () => {
    if (store.player.sound === played) actions.stopSound();
  };
  const loading = format === 'opus' ? Sound.opus(file) : Sound.frames(file, format);
  const started = await Result.fromPromise(loading.then((sound) => Speaker.play(sound, onEnd)));
  if (store.player.sound !== played) {
    if (started.ok) started.unwrap().pause();
    return;
  }
  // With no sound device to play it on, or a file it can't read, the system's player is the next
  // best.
  if (!started.ok) {
    store.player.sound = null;
    console.log('[sound] playing in the app failed:', started.error);
    return void OS.open(file);
  }
  played.track = started.unwrap();
  actions.repaintPlayer();
  const timer = node.timers.setInterval(() => {
    if (store.player.sound === played) actions.repaintPlayer();
    else node.timers.clearInterval(timer);
  }, POSITION_TICK_MS);
  timer.unref();
};
