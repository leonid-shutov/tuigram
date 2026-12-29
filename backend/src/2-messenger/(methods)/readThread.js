/** @type {MessengerModule['readThread']} */
async (chatId, threadId, upTo) => {
  const peer = await messenger.tg.resolvePeer(chatId);
  await messenger.tg.call({ _: 'messages.readDiscussion', peer, msgId: threadId, readMaxId: upTo });
};
