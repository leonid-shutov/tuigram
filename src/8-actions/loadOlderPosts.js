// The reentrancy latch, as in loadOlderPage: `up` and the prefetch in 6-ui can both fire this
// while a page is in flight.
let loadingPosts = false;
// Each stream's very first post, by key, learned when the feed had nothing older to give. Without
// it, every keypress near the top of a stream read back to its start would ask again.
/** @type {Map<import('../../types/domain').Stream, string>} */
const firstPostKeys = new Map();

/** @type {Actions['loadOlderPosts']} */
async (stream) => {
  const oldest = store.chat.oldestPost(stream);
  // Nothing loaded yet: the newest page is still on its way.
  if (loadingPosts || oldest === null) return;
  const key = Message.key(oldest);
  if (firstPostKeys.get(stream) === key) return;
  loadingPosts = true;

  const spinner = ui.chat.spin();
  const paged = await Result.fromPromise(messenger.getFeedPage({ before: oldest }));
  spinner.stop();
  loadingPosts = false;
  if (!paged.ok) return void ui.errors.report(Locale.t('Could not load older messages.'), paged.error);

  const page = paged.unwrap();
  if (page.length === 0) return void firstPostKeys.set(stream, key);
  // The stream was left and opened afresh meanwhile: the page belongs under a post it no longer has.
  const now = store.chat.oldestPost(stream);
  if (now === null || Message.key(now) !== key) return;

  // the page is newest-first; the store takes it oldest-first
  const landed = store.chat.prependPosts(stream, page.toReversed());
  for (const post of landed) actions.loadThumb(post);
  actions.loadReplies(landed);
};
