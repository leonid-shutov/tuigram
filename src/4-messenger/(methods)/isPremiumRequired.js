/** @type {MessengerModule['isPremiumRequired']} */
(error) => {
  // eslint-disable-next-line no-extra-parens -- JSDoc type-assertion cast, not redundant
  const text = /** @type {any} */ (error)?.text;
  return text === 'PREMIUM_ACCOUNT_REQUIRED';
};
