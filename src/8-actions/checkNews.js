// Telegram's refusal hides News; any other failure is a hiccup, and News stays on offer: `n` then
// says what went wrong.
/** @type {Actions['checkNews']} */
async () => {
  const answered = await Result.fromPromise(messenger.getFeedPage({ limit: 1 }));
  store.news.available = answered.ok || !messenger.isPremiumRequired(answered.error);
  if (!answered.ok && store.news.available) Crash.soft(answered.error);
  actions.repaintDialogs();
  actions.repaintHints();
};
