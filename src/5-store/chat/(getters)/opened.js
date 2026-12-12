/** @type {() => ChatStoreSelf['opened']} */
() => {
  const { place } = self;
  if (place === null) return null;
  if (place.kind === 'stream') return self.streams[place.stream];
  return self.getById(place.chatId);
};
