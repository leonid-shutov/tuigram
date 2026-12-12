/** @type {Actions['loadOlder']} */
async () => {
  const place = store.chat.place;
  if (place === null) return;
  if (place.kind === 'chat') await actions.loadOlderPage(place.chatId);
  else await actions.loadOlderPosts(place.stream);
};
