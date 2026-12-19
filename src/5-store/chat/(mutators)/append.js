/** @type {TimelineMutator<ChatStoreSelf['append']>} */
const append = ({ messages }, message) => {
  messages.push(message);
};

TimelineMutation(append);
