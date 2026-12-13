/** @type {typeof Place.equals} */
(a, b) => {
  if (a.kind === 'chat') return b.kind === 'chat' && a.chatId === b.chatId;
  return b.kind === 'stream' && a.stream === b.stream;
};
