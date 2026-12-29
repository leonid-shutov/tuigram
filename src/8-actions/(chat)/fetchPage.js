/** @type {Actions['fetchPage']} */
async (place, request, failure) => {
  const spinner = ui.chat.spin();
  const paged = await Result.fromPromise(messenger.getPage(place, { limit: config.history.pageSize, ...request }));
  spinner.stop();
  if (paged.ok) return paged.unwrap();
  ui.errors.report(Locale.t(failure), paged.error);
  return null;
};
