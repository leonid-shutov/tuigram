/** @type {ChatStoreSelf['isInChat']} */
(message) => {
  const chat = self.getById(message.chatId);
  if (chat === null) return false;
  const key = Message.key(message);
  return chat.messages.some((cached) => Message.key(cached) === key);
};
