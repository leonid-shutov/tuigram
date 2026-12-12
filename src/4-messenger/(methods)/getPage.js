/** @type {MessengerModule['getPage']} */
async (chatId, { before = null, limit } = {}) => {
  let offset = undefined;
  let size = config.history.firstPageSize;
  if (before !== null) {
    const partIds = await self.albumIds(chatId, before);
    offset = { id: Math.min(...partIds), date: 0 };
    size = config.history.pageSize;
  }

  // the first message in the array is the most recent message in the chat
  const history = await messenger.tg.getHistory(chatId, { offset, limit: limit ?? size });
  return self.foldAlbums(history, history.next === undefined);
};
