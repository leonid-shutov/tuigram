/** @type {Actions['stopSound']} */
() => {
  const sound = store.player.sound;
  if (sound === null) return;
  store.player.sound = null;
  sound.track?.pause();
  ui.chat.paintPlayer(sound.key, null);
};
