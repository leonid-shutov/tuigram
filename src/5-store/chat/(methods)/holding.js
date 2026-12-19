/** @type {ChatStoreSelf['holding']} */
(messageIds) => {
  const wanted = new Set(messageIds);
  const held = [...self.timelines.values()].flatMap(({ messages }) => messages.filter(Message.isConfirmed));
  return [...new Set(held.filter(({ id }) => wanted.has(id)).map(({ chatId }) => chatId))];
};
