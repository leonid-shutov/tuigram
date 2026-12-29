/** @type {PickerSelf['showFound']} */
(found) => {
  self.search.show(found.items, found.selected);
  self.paintStatus(found.count === 0 ? Locale.t('Nothing found') : Locale.t('Found: %s', found.count));
};
