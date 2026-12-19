// The count is no more than a hint, so a failure to get it goes to the log alone.
/** @type {Actions['recountComments']} */
async (post) => {
  const counted = await Result.fromPromise(messenger.countComments(post.chatId, post.id));
  if (!counted.ok) return void Crash.soft(counted.error);
  const comments = counted.unwrap();
  const cached = store.chat.findConfirmed(post.chatId, post.id);
  if (cached === null || cached.comments === comments) return;
  store.chat.replace(post.chatId, { ...cached, comments });
};
