/** @type {ChatStoreSelf['isInOpened']} */
(message) => {
  const { opened } = self;
  if (opened === null) return false;
  const key = Message.key(message);
  return opened.window.messages.some((held) => Message.key(held) === key);
};
