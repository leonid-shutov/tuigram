// A timeline mutator names its place first and is handed the cached timeline itself; a place that
// isn't cached is left alone, and the mutator answers null.
/** @type {typeof TimelineMutation} */
(mutate) =>
  Mutation(self, (/** @type {import('../../../../types/domain').Place} */ place, /** @type {any} */ ...args) => {
    const timeline = self.timelineOf(place);
    return timeline === null ? null : mutate(timeline, ...args);
  });
