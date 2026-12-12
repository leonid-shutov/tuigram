// Wherever the message is held, so its chat and every stream show the same copy. By key: every
// caller found it with `findConfirmed` or `findPart`, so it's never a pending one.
Mutation(
  self,
  /** @type {ChatStoreSelf['replace']} */
  (chatId, message, replacedId = message.id) => {
    const key = Message.key({ chatId, id: replacedId });
    let isHeld = false;
    for (const { messages } of self.holdersOf(chatId)) {
      const index = messages.findIndex((cached) => Message.key(cached) === key);
      if (index === -1) continue;
      messages[index] = message;
      isHeld = true;
    }
    if (!isHeld) Crash.hard(new Error(`message ${key} is not cached`));
  },
);
