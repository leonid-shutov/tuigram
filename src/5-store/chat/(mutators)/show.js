Mutation(
  self,
  /** @type {ChatStoreSelf['show']} */
  (timeline, page) => {
    const landed = Span.join(timeline.window, page);
    if (landed === null) timeline.window = { ...page };
    self.meet(timeline);
    self.forgetMarks();
    return landed ?? page.messages;
  },
);
