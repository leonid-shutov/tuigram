// The open chat is left, and the pane shows nothing. Not a `Mutation`: the store emits only for
// the open chat, and once this has run there is none, so the repaints are told directly.
/** @type {ChatStoreSelf['close']} */
() => {
  const left = self.opened;
  if (left === null) return;
  self.trim(left);
  self.place = null;
  self.inboxUnread = null;
  self.emitter.emit('change');
};
