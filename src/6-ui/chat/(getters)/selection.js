// What the message commands act on: the marked bubbles' messages, in order, or failing any the one
// under the cursor. Like the cursor it reads the bubbles' own copies, which `render` marks.
/** @type {() => ChatSection['selection']} */
() => {
  const marked = [...self.views].filter((view) => view.marked).map((view) => view.message);
  if (marked.length > 0) return marked;
  const message = self.selectedMessage;
  return message === null ? [] : [message];
};
