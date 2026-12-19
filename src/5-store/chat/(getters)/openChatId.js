/** @type {() => ChatStoreSelf['openChatId']} */
() => {
  const { place } = self;
  return place !== null && place.kind === 'chat' ? place.chatId : null;
};
