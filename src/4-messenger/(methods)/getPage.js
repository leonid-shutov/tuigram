/** @type {MessengerModule['getPage']} */
(place, { limit, before = null }) =>
  place.kind === 'chat' ? self.getHistoryPage(place.chatId, before, limit) : self.getFeedPage(before, limit);
