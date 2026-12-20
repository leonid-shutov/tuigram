// One engine for the app, made on the first sound and started only while a sound plays: a started
// engine holds the sound device. Where there is no device, starting fails, with ALSA's complaints
// written straight over the screen; the failure is kept, so that happens once.
/** @type {import('@opentui/core').Audio | null} */
let engine = null;
/** @type {unknown} */
let failure = null;

/** @type {typeof Speaker.engine} */
({
  start: () => {
    if (failure !== null) throw failure;
    try {
      engine ??= world.audio.create();
      if (!engine.start()) throw new Error('the sound device did not start');
      return engine;
    } catch (error) {
      failure = error;
      screen.repaint();
      throw error;
    }
  },
  stop: () => {
    engine?.stop();
  },
});
