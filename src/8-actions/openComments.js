// The selected post's comments, over the place it is in. Where they are takes a request of its own;
// until it answers, the post's place stays on screen.
/** @type {Actions['openComments']} */
async () => {
  const post = ui.chat.selectedMessage;
  const from = store.chat.place;
  if (from === null || !Message.isConfirmed(post) || post.comments === null) return;
  const spinner = ui.chat.spin();
  const found = await Result.fromPromise(messenger.getDiscussion(post));
  spinner.stop();
  if (!found.ok) return void ui.errors.report(Locale.t('Could not load the comments.'), found.error);
  const discussion = found.unwrap();
  if (discussion === null) return void ui.errors.report(Locale.t('Could not load the comments.'), null);
  // Left while the request was in flight: the comments would open over another place.
  if (!store.chat.isOpen(from)) return;

  const { chatId, threadId, inboxReadUpTo, unreadCount } = discussion;
  /** @type {Place} */
  const place = { kind: 'thread', chatId, threadId, post: { chatId: post.chatId, id: post.id } };
  const inboxUnread = unreadCount === 0 ? null : { after: inboxReadUpTo, count: unreadCount };
  await actions.enter(place, inboxUnread);
};
