// Wherever they are marked, as `remove` drops them: the visit that marked them may be gone by now.
Mutation(
  self,
  /** @type {ChatStoreSelf['unmark']} */
  (messages) => {
    const keys = new Set(messages.map(Message.key));
    for (const visit of self.visits) visit.marked = new Set([...visit.marked].filter((key) => !keys.has(key)));
  },
);
