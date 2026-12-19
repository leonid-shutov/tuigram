// Telegram doesn't send a post's comment count as it changes: the official clients ask for it.
/** @type {MessengerModule['countComments']} */
async (chatId, postId) => {
  const answer = await messenger.tg.call({
    _: 'messages.getMessagesViews',
    peer: await messenger.tg.resolvePeer(chatId),
    id: [postId],
    increment: false,
  });
  const replies = answer.views[0].replies;
  return replies === undefined || !replies.comments ? null : replies.replies;
};
