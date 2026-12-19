/** @type {typeof Place.key} */
(place) => {
  if (place.kind === 'chat') return `chat:${place.chatId}`;
  if (place.kind === 'stream') return `stream:${place.stream}`;
  return `thread:${place.chatId}:${place.threadId}`;
};
