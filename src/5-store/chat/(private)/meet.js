/** @type {ChatStoreSelf['meet']} */
(timeline) => {
  const { newest, window } = timeline;
  if (window !== newest && Span.join(newest, window) !== null) timeline.window = newest;
};
