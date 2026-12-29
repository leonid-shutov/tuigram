/** The reaction `toReactions` keyed this way. @param {string} key @returns {import('@mtcute/node').tl.TypeReaction} */
const toInputReaction = (key) =>
  key.startsWith('custom:')
    ? {
        _: 'reactionCustomEmoji',
        documentId: npm['@mtcute/node'].Long.fromString(key.slice('custom:'.length)),
      }
    : { _: 'reactionEmoji', emoticon: key };

// The update Telegram answers with must be dispatched: in a private chat it is an edit, which mtcute
// would otherwise keep from the app as our own doing, and the reaction would never show. What
// `sendReaction` returns is no use: for a channel's post it can be the discussion group's copy.
// An album's reactions are its first part's, whichever part they are sent to.
/** @type {MessengerModule['react']} */
async (message, keys) => {
  const { chatId, id } = message;
  await messenger.tg.sendReaction({ chatId, message: id, emoji: keys.map(toInputReaction), shouldDispatch: true });
};
