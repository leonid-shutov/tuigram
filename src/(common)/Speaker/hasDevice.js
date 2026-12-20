// A video opens the sound device itself, and with none plays on silently, ALSA's complaints over
// the screen: asked first, the engine has them repainted, and only once.
/** @type {typeof Speaker.hasDevice} */
() => {
  const started = Result.from(() => Speaker.engine.start());
  Speaker.engine.stop();
  return started.ok;
};
