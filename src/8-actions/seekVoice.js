/** @type {Actions['seekVoice']} */
(seconds) => {
  const voice = store.player.voice;
  const message = ui.chat.selectedMessage;
  if (voice === null || voice.track === null || message === null || Message.key(message) !== voice.key) return false;
  const track = voice.track;
  void track.seek(track.position + seconds).then(actions.repaintPlayer);
  return true;
};
