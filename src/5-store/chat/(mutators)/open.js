Mutation(
  self,
  /** @type {ChatStoreSelf['open']} */
  (place, inboxUnread) => {
    self.leave();
    self.visit = { place, inboxUnread };
    self.cache(place);
  },
);
