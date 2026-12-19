/** @type {ChatStoreSelf['newest']} */
(place) => self.messagesOf(place).findLast(Message.isConfirmed) ?? null;
