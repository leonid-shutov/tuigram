Mutation(
  self,
  /** @type {ChatStoreSelf['toggleMark']} */
  (message) => {
    const visit = self.visit;
    if (visit === null) return;
    const key = Message.key(message);
    const marked = new Set(visit.marked);
    if (!marked.delete(key)) marked.add(key);
    visit.marked = marked;
  },
);
