// Telegram's refusal hides News; any other failure is a hiccup, and News stays on offer: `n` then
// says what went wrong.
/** @type {Actions['checkNews']} */
async () => {
  const answered = await Result.fromPromise(messenger.getPage({ kind: 'stream', stream: 'news' }, { limit: 1 }));
  const hasNews = answered.ok || !messenger.isPremiumRequired(answered.error);
  store.streams.available = hasNews ? ['news'] : [];
  if (!answered.ok && hasNews) Crash.soft(answered.error);
  actions.repaintDialogs();
  actions.repaintHints();
};
