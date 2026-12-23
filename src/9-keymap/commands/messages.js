// On the selection: every marked message, or failing any the one under the cursor. While any is
// marked these are the only message commands bound; the rest act on one message.
/** @type {MessageCommands} */
({
  'messages.forward': {
    title: 'Forward message',
    hint: 'Forward',
    priority: 'essential',
    appliesTo: Message.isConfirmed,
    run: () => actions.forwardSelected(),
  },
  'messages.delete': {
    title: 'Delete message',
    hint: 'Delete',
    priority: 'essential',
    appliesTo: (message) => message.deleteScopes.length > 0,
    run: () => actions.deleteSelected(),
  },
});
