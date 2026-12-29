/** @type {PickerSection['focus']} */
() => {
  // A finder opens on what it last found, if anything.
  self.search.reset(self.finder === null ? '' : self.found?.query);
  self.component.visible = true;
  self.search.focus();
};
