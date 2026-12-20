// The position on the chat's border moves this often while it plays.
const POSITION_TICK_MS = 500;

/** @type {Actions['playVoice']} */
async (media) => {
  const current = store.player.voice;
  if (current !== null && current.key === media.fileKey) {
    // Still on its way: the Enter that sent for it is all it takes.
    if (current.track === null) return;
    if (current.track.paused) await current.track.resume();
    else current.track.pause();
    return void actions.repaintPlayer();
  }
  actions.stopVoice();
  /** @type {PlayedVoice} */
  const voice = { key: media.fileKey, track: null };
  store.player.voice = voice;
  const cached = await Result.fromPromise(actions.cacheMedia(media));
  if (store.player.voice !== voice) return;
  if (!cached.ok) {
    store.player.voice = null;
    return void ui.errors.report(Locale.t('Could not open the media.'), cached.error);
  }
  const file = cached.unwrap();
  const onEnd = () => {
    if (store.player.voice === voice) actions.stopVoice();
  };
  const started = await Result.fromPromise(Voice.decode(file).then((pcm) => Speaker.play(pcm, onEnd)));
  if (store.player.voice !== voice) {
    if (started.ok) started.unwrap().pause();
    return;
  }
  // With no sound to play it on, or a file it can't decode, the system's player is the next best.
  if (!started.ok) {
    store.player.voice = null;
    console.log('[voice] playing in the app failed:', started.error);
    return void OS.open(file);
  }
  voice.track = started.unwrap();
  actions.repaintPlayer();
  const timer = node.timers.setInterval(() => {
    if (store.player.voice === voice) actions.repaintPlayer();
    else node.timers.clearInterval(timer);
  }, POSITION_TICK_MS);
  timer.unref();
};
