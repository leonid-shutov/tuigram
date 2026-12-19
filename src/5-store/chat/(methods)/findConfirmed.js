/** @type {ChatStoreSelf['findConfirmed']} */
(chatId, messageId) => {
  const key = Message.key({ chatId, id: messageId });
  /** @param {ChatMessage} message @returns {message is import('../../../../types/domain').Message} */
  const isWanted = (message) => Message.isConfirmed(message) && Message.key(message) === key;
  for (const { messages } of self.timelines.values()) {
    const found = messages.find(isWanted);
    if (found !== undefined) return found;
  }
  return null;
};
