/** @type {ChatStoreSelf['isOpen']} */
(target) => {
  const { place } = self;
  if (place === null) return false;
  return place.kind === 'chat' ? place.chatId === target : place.stream === target;
};
