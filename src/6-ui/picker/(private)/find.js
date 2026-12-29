// A finder is asked once typing pauses, not at every key.
const PAUSE_MS = 300;

/** @type {PickerSelf['find']} */
(query) => {
  const { request, found } = self;
  if (request === null) return;
  node.timers.clearTimeout(self.pause);
  self.pause = undefined;
  self.paintStatus('');
  if ('items' in request) return void self.search.show(Fuzzy.rank(query, request.items), 0);
  if (found !== null && found.query === query) return void self.showFound(found);
  if (query.trim() === '') {
    self.found = null;
    return void self.search.show([], 0);
  }
  // What was found for the query before stays until the new one's answer replaces it.
  self.paintStatus(Locale.t('Searching…'));
  const { key, fetch } = request.find;
  const pause = node.timers.setTimeout(async () => {
    const page = await fetch(query, null);
    // Typed on, or opened again, meanwhile.
    if (self.pause !== pause) return;
    if (page === null) return void self.paintStatus('');
    self.found = { key, query, selected: 0, ...page };
    self.showFound(self.found);
  }, PAUSE_MS);
  self.pause = pause;
};
