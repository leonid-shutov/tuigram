/** @typedef {import('@mtcute/node').tl.RawAvailableReaction} AvailableReaction */
/** @typedef {import('@mtcute/node').tl.TypeChatReactions} ChatReactions */

/** @type {Promise<AvailableReaction[]> | null} */
let reactionCatalog = null;
/** @type {Map<number, Promise<import('../../../types/domain').ReactionRules>>} */
const rulesByChat = new Map();

// Every reaction Telegram has, named as its apps name them (`Thumbs Up`). A large answer, its
// animations included: asked for once, when first needed, and again only if that failed.
/** @returns {Promise<AvailableReaction[]>} */
const allReactions = () => {
  if (reactionCatalog === null) {
    reactionCatalog = messenger.tg
      .call({ _: 'messages.getAvailableReactions', hash: 0 })
      .then((answer) => (answer._ === 'messages.availableReactions' ? answer.reactions : []));
    reactionCatalog.catch(() => (reactionCatalog = null));
  }
  return reactionCatalog;
};

/** @param {number} chatId @returns {Promise<ChatReactions>} */
const allowedIn = async (chatId) => {
  const [peerType, bareId] = npm['@mtcute/node'].parseMarkedPeerId(chatId);
  // A private chat takes any reaction.
  if (peerType === 'user') return { _: 'chatReactionsAll' };
  const answer =
    peerType === 'chat'
      ? await messenger.tg.call({ _: 'messages.getFullChat', chatId: bareId })
      : await messenger.tg.call({ _: 'channels.getFullChannel', channel: await messenger.tg.resolveChannel(chatId) });
  const full = answer.fullChat;
  // Not saying is taken as anything goes: Telegram refuses a reaction the chat doesn't take anyway.
  return ('availableReactions' in full ? full.availableReactions : undefined) ?? { _: 'chatReactionsAll' };
};

// A custom emoji is a sticker the terminal can't draw, so it is never offered.
/** @param {ChatReactions} allowed @param {AvailableReaction[]} usable @returns {string[]} */
const emojisAllowed = (allowed, usable) => {
  if (allowed._ === 'chatReactionsAll') return usable.map(({ reaction }) => reaction);
  if (allowed._ === 'chatReactionsNone') return [];
  return allowed.reactions.flatMap((reaction) => (reaction._ === 'reactionEmoji' ? [reaction.emoticon] : []));
};

/** @param {number} chatId @returns {Promise<import('../../../types/domain').ReactionRules>} */
const fetchRules = async (chatId) => {
  const isPremium = messenger.tg.storage.self.getCached()?.isPremium ?? false;
  const limitField = isPremium ? 'reactions_user_max_premium' : 'reactions_user_max_default';
  const [reactions, allowed, limit] = await Promise.all([
    allReactions(),
    allowedIn(chatId),
    messenger.tg.appConfig.getField(limitField, 1),
  ]);
  const usable = reactions.filter((reaction) => !reaction.inactive && (isPremium || !reaction.premium));
  const titles = new Map(reactions.map(({ reaction, title }) => [reaction, title]));
  const choices = emojisAllowed(allowed, usable).map((emoji) => ({ emoji, title: titles.get(emoji) ?? '' }));
  return { choices, limit };
};

// A chat's rules rarely change, and a reaction it no longer takes is refused: they are asked for
// once a session, unless asking failed.
/** @type {MessengerModule['getReactionRules']} */
(chatId) => {
  const cached = rulesByChat.get(chatId);
  if (cached !== undefined) return cached;
  const request = fetchRules(chatId);
  rulesByChat.set(chatId, request);
  request.catch(() => rulesByChat.delete(chatId));
  return request;
};
