// Telegram forwards and deletes the messages of one chat per call. A run of the same chat's messages
// makes one batch, so the batches keep the messages' order; an album is every one of its parts.
/** @type {MessengerSelf['batches']} */
(messages) => {
  /** @type {{ chatId: number, ids: number[] }[]} */
  const batches = [];
  for (const { chatId, partIds } of messages) {
    const last = batches.at(-1);
    if (last?.chatId === chatId) last.ids.push(...partIds);
    else batches.push({ chatId, ids: [...partIds] });
  }
  return batches;
};
