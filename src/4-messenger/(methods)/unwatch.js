/** @type {MessengerModule['unwatch']} */
async () => {
  const watched = self.watched;
  if (watched === null) return;
  self.watched = null;
  await messenger.tg.closeChat(watched);
};
