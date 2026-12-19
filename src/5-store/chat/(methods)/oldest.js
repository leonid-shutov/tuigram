/** @type {ChatStoreSelf['oldest']} */
(place) => self.messagesOf(place).find(Message.isConfirmed) ?? null;
