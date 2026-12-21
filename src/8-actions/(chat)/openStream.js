/** @type {Actions['openStream']} */
async (stream) => {
  /** @type {Place} */
  const place = { kind: 'stream', stream };
  ui.dialogs.select(place);
  navigation.select('chat');
  if (!store.chat.isOpen(place)) await actions.enter(place, null);
};
