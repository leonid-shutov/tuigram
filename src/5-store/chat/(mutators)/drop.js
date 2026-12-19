/** @type {TimelineMutator<ChatStoreSelf['drop']>} */
const drop = (timeline, tempId) => {
  const index = timeline.messages.findIndex(({ id }) => id === tempId);
  if (index !== -1) timeline.messages.splice(index, 1);
};

TimelineMutation(drop);
