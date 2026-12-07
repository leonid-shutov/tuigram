/** @type {() => ChatStoreSelf['openChatId']} */
() => (self.place === null || self.place.kind !== 'chat' ? null : self.place.chatId);
