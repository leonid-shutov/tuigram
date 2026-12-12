/** @type {ChatStoreSelf['isInOpened']} */
(message) => {
  const { opened } = self;
  if (opened === null) return false;
  const key = Message.key(message);
  return opened.messages.some((cached) => Message.key(cached) === key);
};
