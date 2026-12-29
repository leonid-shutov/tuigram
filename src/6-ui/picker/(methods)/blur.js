/** @type {PickerSection['blur']} */
() => {
  node.timers.clearTimeout(self.pause);
  self.component.visible = false;
  self.search.blur();
};
