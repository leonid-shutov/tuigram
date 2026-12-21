// The reentrancy latch lives in this file's lexical scope, not on the module: both `up` and the
// prefetch in 6-ui can fire this while a page is in flight.
let loading = false;
// Each place's very first message, by `Message.key`, learned when Telegram had nothing older to give.
// Without it, every keypress near the top of a place read back to its start would ask again.
/** @type {Map<string, string>} */
const firstKeys = new Map();

/** @type {Actions['loadOlder']} */
async () => {
  const place = store.chat.place;
  const oldest = place === null ? null : store.chat.oldest(place);
  // Nothing loaded yet: the newest page is still on its way.
  if (loading || place === null || oldest === null) return;
  const key = Message.key(oldest);
  if (firstKeys.get(Place.key(place)) === key) return;
  loading = true;

  const spinner = ui.chat.spin();
  const { pageSize } = config.history;
  const paged = await Result.fromPromise(messenger.getPage(place, { limit: pageSize, before: oldest }));
  spinner.stop();
  loading = false;
  if (!paged.ok) return void ui.errors.report(Locale.t('Could not load older messages.'), paged.error);

  const page = paged.unwrap();
  if (page.length === 0) return void firstKeys.set(Place.key(place), key);
  // The place was left and trimmed meanwhile, or its oldest message was deleted: the page belongs
  // under a message it no longer has, and would land below a gap.
  const now = store.chat.oldest(place);
  if (now !== null && Message.key(now) === key) actions.landPage(place, page);
};
