/** @type {MessengerModule['forwardMessages']} */
async (messages, toChatId) => {
  const sent = [];
  // One after another: the copies land in the order the messages are in.
  for (const { chatId, ids } of self.batches(messages)) {
    const copies = await messenger.tg.forwardMessagesById({ fromChatId: chatId, toChatId, messages: ids });
    sent.push(...copies);
  }
  return self.foldAlbums(sent, { newest: false, oldest: false });
};
