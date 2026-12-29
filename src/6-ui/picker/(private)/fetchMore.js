// The next page is asked for a few rows ahead, so it is usually in by the time the cursor gets there.
const AHEAD = 5;

/** @type {PickerSelf['fetchMore']} */
async () => {
  const { finder, found } = self;
  if (finder === null || found === null || found.next === null || self.fetching) return;
  if (self.search.list.getSelectedIndex() < found.items.length - AHEAD) return;
  self.fetching = true;
  const page = await finder.fetch(found.query, found.next);
  self.fetching = false;
  // Searched for something else meanwhile.
  if (page === null || self.found !== found) return;
  found.items = [...found.items, ...page.items];
  found.next = page.next;
  // Reopened meanwhile on the same results, by a finder of its own: they are still the ones shown.
  if (self.finder !== null) self.search.show(found.items, self.search.list.getSelectedIndex());
};
