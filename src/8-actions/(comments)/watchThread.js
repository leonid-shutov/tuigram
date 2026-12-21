/** @type {Actions['watchThread']} */
() => {
  const place = store.chat.place;
  const watched = place !== null && place.kind === 'thread' ? messenger.watch(place.chatId) : messenger.unwatch();
  void watched.catch((error) => Crash.soft(error));
};
