// A page lands on top of the timeline, down to the first message the timeline already has: so a page
// that lands twice — a chat opened while its preload is in flight fetches it again — adds nothing
// the second time, and what was sent or arrived while it was in flight stays below the history.
/** @type {TimelineMutator<ChatStoreSelf['prepend']>} */
const prepend = ({ messages }, older) => {
  const held = new Set(messages.map(Message.key));
  const overlap = older.findIndex((message) => held.has(Message.key(message)));
  const landed = overlap === -1 ? older : older.slice(0, overlap);
  messages.unshift(...landed);
  return landed;
};

TimelineMutation(prepend);
