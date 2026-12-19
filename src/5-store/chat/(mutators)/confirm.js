// The stream may have delivered the server's copy before `send` returned it: then the pending
// entry simply goes. A pending entry already dropped is nothing to confirm.
/** @type {TimelineMutator<ChatStoreSelf['confirm']>} */
const confirmPending = (timeline, tempId, message) => {
  const index = timeline.messages.findIndex(({ id }) => id === tempId);
  if (index === -1) return;
  const isCached = timeline.messages.some((cached) => Message.isConfirmed(cached) && cached.id === message.id);
  if (isCached) timeline.messages.splice(index, 1);
  else timeline.messages[index] = message;
};

TimelineMutation(confirmPending);
