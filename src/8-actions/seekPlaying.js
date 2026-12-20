/** @type {Actions['seekPlaying']} */
(seconds) => {
  const playing = store.player.playing;
  const message = ui.chat.selectedMessage;
  if (playing === null || playing.track === null || message === null || Message.key(message) !== playing.key) {
    return false;
  }
  const track = playing.track;
  void track.seek(track.position + seconds).then(actions.repaintPlayer);
  return true;
};
