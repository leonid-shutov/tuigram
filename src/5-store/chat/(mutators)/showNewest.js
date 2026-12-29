Mutation(
  self,
  /** @type {ChatStoreSelf['showNewest']} */
  (timeline) => {
    timeline.window = timeline.newest;
    self.forgetMarks();
  },
);
