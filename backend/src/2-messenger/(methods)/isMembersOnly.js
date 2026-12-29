/** @type {MessengerModule['isMembersOnly']} */
(error) => {
  // eslint-disable-next-line no-extra-parens -- JSDoc type-assertion cast, not redundant
  const text = /** @type {any} */ (error)?.text;
  return text === 'CHAT_GUEST_SEND_FORBIDDEN';
};
