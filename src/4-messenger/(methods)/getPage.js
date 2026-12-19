/** @type {MessengerModule['getPage']} */
(place, { limit, before = null }) => {
  if (place.kind === 'chat') return self.getHistoryPage(place.chatId, before, limit);
  if (place.kind === 'stream') return self.getFeedPage(before, limit);
  return self.getThreadPage(place, before, limit);
};
