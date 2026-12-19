// A stream is asked for, never pushed to: a post reaches it with its next visit.
/** @type {typeof Place.takes} */
(place, message) => {
  if (place.kind === 'stream' || place.chatId !== message.chatId) return false;
  return place.kind === 'chat' || message.threadId === place.threadId;
};
