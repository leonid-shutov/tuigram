/** @type {TimelineMutator<ChatStoreSelf['drop']>} */
const drop = ({ newest: { messages } }, tempId) => {
  const index = messages.findIndex(({ id }) => id === tempId);
  if (index !== -1) messages.splice(index, 1);
};

TimelineMutation(drop);
