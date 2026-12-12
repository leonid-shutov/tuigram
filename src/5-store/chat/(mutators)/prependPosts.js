// The feed orders posts by when they went out, not by id, so what a page adds is told by key alone:
// a post landing twice adds nothing the second time.
Mutation(
  self,
  /** @type {ChatStoreSelf['prependPosts']} */
  (stream, older) => {
    const timeline = self.streams[stream];
    const held = new Set(timeline.messages.map(Message.key));
    const landed = older.filter((post) => !held.has(Message.key(post)));
    timeline.messages.unshift(...landed);
    return landed;
  },
);
