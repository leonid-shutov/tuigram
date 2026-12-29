// mtcute's own `getDiscussionMessage` gives the root alone, without where reading stopped. The
// copies of an album come newest first, and its thread starts from the oldest.
/** @type {MessengerModule['getDiscussion']} */
async (post) => {
  const answer = await messenger.tg.call({
    _: 'messages.getDiscussionMessage',
    peer: await messenger.tg.resolvePeer(post.chatId),
    msgId: post.id,
  });
  const root = answer.messages.at(-1);
  if (root === undefined || root._ === 'messageEmpty') return null;
  return {
    chatId: npm['@mtcute/node'].getMarkedPeerId(root.peerId),
    threadId: root.id,
    // A thread never opened has no read mark: all of it is unread, from the post on.
    inboxReadUpTo: answer.readInboxMaxId ?? root.id,
    unreadCount: answer.unreadCount,
  };
};
