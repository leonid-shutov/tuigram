// What plays in the app stops: it would play twice.
/** @type {Actions['openOutside']} */
() => {
  const message = ui.chat.selectedMessage;
  const medium = ui.chat.selectedMedium;
  if (message === null || medium === null || message.pending || !Media.isOpenable(medium)) return;
  if (store.player.playing?.key === Message.key(message)) actions.stopPlaying();
  void actions.openMedia(medium);
};
