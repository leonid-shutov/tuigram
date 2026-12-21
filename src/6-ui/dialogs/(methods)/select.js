/** @type {DialogsSection['select']} */
(place) => {
  /** @type {DialogOption[]} */
  const rows = self.list.options;
  const index = rows.findIndex((row) => Place.equals(row.place, place));
  if (index !== -1) self.list.setSelectedIndex(index);
};
