/** @type {MessengerSelf['getHistoryPage']} */
async (chatId, before, limit) => {
  // Below an album's oldest part, which the message's own id may not be.
  const offset = before === null ? undefined : { id: Math.min(...before.partIds), date: 0 };
  const history = await messenger.tg.getHistory(chatId, { offset, limit });
  return self.foldAlbums(history, history.next === undefined);
};
