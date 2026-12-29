// A thread is searched in its group, under its root.
/** @type {MessengerModule['searchMessages']} */
async (place, query, { limit, below }) => {
  const found = await messenger.tg.searchMessages({
    chatId: place.chatId,
    query,
    offset: below ?? 0,
    limit,
    threadId: place.kind === 'thread' ? place.threadId : undefined,
  });
  return { messages: found.map(self.toMessage), count: found.total };
};
