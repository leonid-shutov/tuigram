// Replying and editing go through the message box, so only a message of the chat it writes to takes them.
/** @param {ChatMessage} message */
const isWrittenTo = ({ chatId }) => {
  const place = store.chat.place;
  return place !== null && Place.recipient(place) === chatId;
};

// Every comment answers the post its thread starts from: replying to the post is just commenting.
/** @param {ChatMessage} message */
const startsOpenThread = ({ id }) => {
  const place = store.chat.place;
  return place !== null && Place.startsFrom(place, id);
};

/** @type {MessageCommands} */
({
  'message.open': {
    title: 'Open media or link',
    hint: 'Open',
    priority: 'essential',
    appliesTo: Message.isOpenable,
    run: () => actions.openSelected(),
  },
  // For what the app shows or plays itself: pictures in a terminal are only cells.
  'message.openOutside': {
    title: 'Open in default app',
    hint: false,
    appliesTo: (message) => !message.pending && message.media.some(Media.isOpenable),
    run: () => actions.openOutside(),
  },
  'message.save': {
    title: 'Save file to Downloads',
    hint: false,
    appliesTo: (message) => !message.pending && message.media.some(Media.isFile),
    run: () => actions.saveSelected(),
  },
  'message.comments': {
    title: 'Open comments',
    hint: 'Comments',
    priority: 'essential',
    appliesTo: (message) => Message.isConfirmed(message) && message.comments !== null,
    run: () => actions.openComments(),
  },
  'message.copy': {
    title: 'Copy message text',
    hint: 'Copy',
    priority: 'essential',
    appliesTo: (message) => message.text !== '',
    run: () => actions.copySelected(),
  },
  'message.view': {
    title: 'View message in editor',
    hint: false,
    appliesTo: (message) => message.text !== '',
    run: () => actions.viewSelected(),
  },
  'message.reply': {
    title: 'Reply to message',
    hint: 'Reply',
    priority: 'essential',
    appliesTo: (message) => Message.isConfirmed(message) && isWrittenTo(message) && !startsOpenThread(message),
    run: () => actions.replySelected(),
  },
  'message.forward': {
    title: 'Forward message',
    hint: 'Forward',
    priority: 'essential',
    appliesTo: Message.isConfirmed,
    run: () => actions.forwardSelected(),
  },
  'message.edit': {
    title: 'Edit message',
    hint: 'Edit',
    priority: 'essential',
    appliesTo: (message) => Message.isEditable(message) && isWrittenTo(message),
    run: () => actions.editSelected(),
  },
  'message.delete': {
    title: 'Delete message',
    hint: 'Delete',
    priority: 'essential',
    appliesTo: (message) => message.deleteScopes.length > 0,
    run: () => actions.deleteSelected(),
  },
});
