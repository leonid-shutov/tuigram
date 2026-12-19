Mutation(
  self,
  /** @type {ChatStoreSelf['dismissInboxUnread']} */
  () => {
    if (self.visit !== null) self.visit.inboxUnread = null;
  },
);
