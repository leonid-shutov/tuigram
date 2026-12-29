/** @type {TimelineMutator<ChatStoreSelf['append']>} */
const append = ({ newest }, message) => {
  newest.messages.push(message);
};

TimelineMutation(append);
