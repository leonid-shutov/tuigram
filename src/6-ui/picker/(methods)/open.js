/** @type {PickerSection['open']} */
(request) => {
  self.request = request;
  self.setLabel(request.title);
  self.search.placeholder = request.placeholder;
  // A second line only when some item has one to show, and for as long as the picker is open, so rows
  // don't change height as the query narrows them.
  self.search.list.showDescription = 'find' in request || request.items.some((item) => item.description !== '');
  if ('find' in request && self.found?.key !== request.find.key) self.found = null;
};
