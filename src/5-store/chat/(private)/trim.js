/** @type {ChatStoreSelf['trim']} */
(timeline) => {
  const { firstPageSize } = config.history;
  if (timeline.messages.length > firstPageSize) timeline.messages = timeline.messages.slice(-firstPageSize);
};
