/** @type {Actions['stopVoice']} */
() => {
  const voice = store.player.voice;
  if (voice === null) return;
  store.player.voice = null;
  voice.track?.pause();
  actions.repaintPlayer();
};
