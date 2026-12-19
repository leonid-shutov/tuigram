/** @type {Actions['preloadChats']} */
async () => {
  const top = store.dialogs.all().slice(0, config.history.maxCachedChats);
  for (const { chatId } of top.toReversed()) store.chat.cache({ kind: 'chat', chatId });
  for (const dialog of top) {
    /** @type {Place} */
    const place = { kind: 'chat', chatId: dialog.chatId };
    // Opened meanwhile, or evicted by a chat opened since: nothing to fill.
    if (!store.chat.needsFirstPage(place)) continue;
    const loaded = await Result.fromPromise(actions.loadFirstPage(place, dialog.unreadCount));
    if (loaded.ok) continue;
    Crash.soft(loaded.error);
    if (messenger.isFloodWait(loaded.error)) return;
  }
};
