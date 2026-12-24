// Telegram takes the account's whole set at once. Past the limit the first of the others makes
// way, so with one allowed a new reaction replaces the old. A paid reaction is bought, not toggled.
/** @type {typeof Message.toggleReaction} */
(message, key, limit) => {
  const mine = message.reactions
    .filter((reaction) => reaction.mine && reaction.key !== 'paid')
    .map((reaction) => reaction.key);
  if (mine.includes(key)) return mine.filter((given) => given !== key);
  return [...mine, key].slice(-limit);
};
