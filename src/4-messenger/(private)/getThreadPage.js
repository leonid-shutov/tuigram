// `getReplies` leaves out the root, the group's copy of the post the thread starts from, so it goes
// under the oldest page: the one that came back short.
/** @type {MessengerSelf['getThreadPage']} */
async (thread, before, limit) => {
  const { chatId, threadId } = thread;
  if (before !== null && before.id === threadId) return [];
  const replies = await messenger.tg.call({
    _: 'messages.getReplies',
    peer: await messenger.tg.resolvePeer(chatId),
    msgId: threadId,
    // Below an album's oldest part, as `getHistoryPage` goes.
    offsetId: before === null ? 0 : Math.min(...before.partIds),
    offsetDate: 0,
    addOffset: 0,
    limit,
    maxId: 0,
    minId: 0,
    hash: npm['@mtcute/node'].Long.ZERO,
  });
  // Only an answer to a `hash` is "not modified", and none is sent.
  if (replies._ === 'messages.messagesNotModified') return [];
  const page = self.toPage(replies, limit);
  if (replies.messages.length === limit) return page;
  const [root] = await messenger.tg.getMessages(chatId, [threadId]);
  if (root === null) return page;
  // `getMessageGroup` throws for a message that isn't part of an album.
  const parts = root.groupedId === null ? [root] : await messenger.tg.getMessageGroup({ chatId, message: threadId });
  return [...page, self.toAlbum(parts)];
};
