/** @type {FilePickerSection['focus']} */
() => {
  self.list.clearFilter();
  // The folder as it is now: a file saved since the picker was last open is what you're after.
  self.list.refresh();
  self.component.visible = true;
  self.list.focus();
};
