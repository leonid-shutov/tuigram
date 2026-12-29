const search = SearchList({
  id: 'pickerSearch',
  flexGrow: 1,
  theme: config.theme,
  onQuery: (/** @type {string} */ query) => self.find(query),
});

// However the cursor moves: by key, wheel or click. Where it rests is where a finder's results open
// next time.
search.list.on('selectionChanged', () => {
  if (self.finder !== null && self.found !== null) self.found.selected = search.list.getSelectedIndex();
  void self.fetchMore();
});

search;
