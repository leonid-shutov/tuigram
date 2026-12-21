/** @type {DialogsSection['firstChat']} */
() => {
  /** @type {DialogOption[]} */
  const rows = self.list.options;
  const index = rows.findIndex((row) => row.place.kind === 'chat');
  if (index !== -1) self.list.setSelectedIndex(index);
};
