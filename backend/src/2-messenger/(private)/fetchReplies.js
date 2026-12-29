/** @type {MessengerSelf['fetchReplies']} */
async ({ chatId, threadId }, { id, addOffset }, limit) => {
  const replies = await messenger.tg.call({
    _: 'messages.getReplies',
    peer: await messenger.tg.resolvePeer(chatId),
    msgId: threadId,
    offsetId: id,
    offsetDate: 0,
    addOffset,
    limit,
    maxId: 0,
    minId: 0,
    hash: npm['@mtcute/node'].Long.ZERO,
  });
  // Only an answer to a `hash` is "not modified", and none is sent.
  if (replies._ === 'messages.messagesNotModified') return [];
  return self.fromAnswer(replies);
};
