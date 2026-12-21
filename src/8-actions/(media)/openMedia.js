/** @type {Actions['openMedia']} */
async (media) => {
  const cached = await Result.fromPromise(actions.cacheMedia(media));
  if (!cached.ok) return void ui.errors.report(Locale.t('Could not open the media.'), cached.error);
  const opened = Result.from(() => OS.open(cached.unwrap()));
  if (!opened.ok) ui.errors.report(Locale.t('Could not open the media.'), opened.error);
};
