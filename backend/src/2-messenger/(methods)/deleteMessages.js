/** @type {MessengerModule['deleteMessages']} */
async (messages, scope) => {
  const revoke = scope === 'everyone';
  await Promise.all(
    self.batches(messages).map(({ chatId, ids }) => messenger.tg.deleteMessagesById(chatId, ids, { revoke })),
  );
};
