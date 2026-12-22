// Wherever the messages are held. A reply to a deleted message keeps its place but reads as a deleted
// original, swapped for a new copy like any other change (see store.chat).
Mutation(
  self,
  /** @type {ChatStoreSelf['remove']} */
  (chatId, ids) => {
    const gone = new Set(ids);
    for (const timeline of self.timelines.values()) {
      timeline.messages = timeline.messages
        .filter((message) => message.chatId !== chatId || !gone.has(message.id))
        .map((message) => {
          const { replyTo } = message;
          if (message.chatId !== chatId || replyTo === null || replyTo.id === null) return message;
          if (!gone.has(replyTo.id)) return message;
          return { ...message, replyTo: { id: replyTo.id, sender: null, preview: null, deleted: true } };
        });
    }
    for (const visit of self.visits) {
      const held = new Set(self.messagesOf(visit.place).map(Message.key));
      visit.marked = new Set([...visit.marked].filter((key) => held.has(key)));
    }
  },
);
