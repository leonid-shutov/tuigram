/** @type {ChatStoreSelf['findPart']} */
(chatId, partId) => {
  /** @param {ChatMessage} message @returns {message is import('../../../../types/domain').Message} */
  const isWanted = (message) =>
    Message.isConfirmed(message) && message.chatId === chatId && message.partIds.includes(partId);
  for (const { messages } of self.timelines.values()) {
    const found = messages.find(isWanted);
    if (found !== undefined) return found;
  }
  return null;
};
