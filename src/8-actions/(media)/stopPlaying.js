/** @type {Actions['stopPlaying']} */
() => {
  const playing = store.player.playing;
  if (playing === null) return;
  store.player.playing = null;
  playing.track?.stop();
  ui.chat.paintPlayer(playing.key, null);
};
