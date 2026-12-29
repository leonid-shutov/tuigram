/** @type {ChatStoreSelf['forgetMarks']} */
() => {
  for (const visit of self.visits) {
    const held = new Set(self.messagesOf(visit.place).map(Message.key));
    visit.marked = new Set([...visit.marked].filter((key) => held.has(key)));
  }
};
