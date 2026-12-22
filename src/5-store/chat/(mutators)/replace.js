// Wherever the message is held, so every place shows the same copy. By key: every caller found it
// with `findConfirmed` or `findPart`, so it's never a pending one.
Mutation(
  self,
  /** @type {ChatStoreSelf['replace']} */
  (chatId, message, replacedId = message.id) => {
    const key = Message.key({ chatId, id: replacedId });
    let isHeld = false;
    for (const { messages } of self.timelines.values()) {
      const index = messages.findIndex((cached) => Message.key(cached) === key);
      if (index === -1) continue;
      messages[index] = message;
      isHeld = true;
    }
    if (!isHeld) Crash.hard(new Error(`message ${key} is not cached`));
    // An album's caption moved to another part: the mark follows the message to its new key.
    const next = Message.key(message);
    if (next === key) return;
    for (const visit of self.visits) {
      if (!visit.marked.has(key)) continue;
      const marked = new Set(visit.marked);
      marked.delete(key);
      visit.marked = marked.add(next);
    }
  },
);
