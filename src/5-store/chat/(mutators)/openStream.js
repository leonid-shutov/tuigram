// A stream isn't kept up to date while it's closed, so each visit starts it afresh from its newest
// page rather than show what it held last time.
Mutation(
  self,
  /** @type {ChatStoreSelf['openStream']} */
  (stream) => {
    const left = self.opened;
    if (left !== null) self.trim(left);
    self.streams[stream].messages = [];
    self.place = { kind: 'stream', stream };
    self.inboxUnread = null;
  },
);
