/** @type {MessengerSelf['fetchHistory']} */
(chatId, { id, addOffset }, limit) => messenger.tg.getHistory(chatId, { offset: { id, date: 0 }, addOffset, limit });
