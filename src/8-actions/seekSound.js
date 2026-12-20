/** @type {Actions['seekSound']} */
(seconds) => {
  const sound = store.player.sound;
  const message = ui.chat.selectedMessage;
  if (sound === null || sound.track === null || message === null || Message.key(message) !== sound.key) return false;
  const track = sound.track;
  void track.seek(track.position + seconds).then(actions.repaintPlayer);
  return true;
};
