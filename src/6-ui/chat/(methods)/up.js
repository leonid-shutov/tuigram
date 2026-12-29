/** @type {ChatSection['up']} */
(count = 1) => {
  if (self.selectedIndex > 0) self.selectAt(self.selectedIndex - count);
  self.prefetch();
};
