/** @type {Actions['loadDetails']} */
(messages) => {
  for (const message of messages) actions.loadThumb(message);
  actions.loadReplies(messages);
};
