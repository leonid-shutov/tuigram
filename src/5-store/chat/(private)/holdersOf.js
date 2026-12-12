// Where a chat's messages can be cached: its own cache, when it has one, and every stream, which
// holds copies of the same messages (see 2-chat.js).
/** @type {ChatStoreSelf['holdersOf']} */
(chatId) => {
  const chat = self.getById(chatId);
  const streams = Object.values(self.streams);
  return chat === null ? streams : [chat, ...streams];
};
