// The first page may come once a message far back is on screen already: it lands in `newest` then.
Mutation(
  self,
  /** @type {ChatStoreSelf['extend']} */
  (timeline, page) => {
    const { newest, window } = timeline;
    const landed = Span.join(window, page) ?? Span.join(newest, page) ?? [];
    self.meet(timeline);
    return landed;
  },
);
