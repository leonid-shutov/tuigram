// Telegram sends nothing of a group the account isn't in. mtcute asks for what changed in an open
// one every so often, as the official clients do; each `openChat` needs its own `closeChat`.
/** @type {MessengerModule['watch']} */
async (chatId) => {
  if (self.watched === chatId) return;
  const unwatched = self.unwatch();
  self.watched = chatId;
  await unwatched;
  await messenger.tg.openChat(chatId);
};
