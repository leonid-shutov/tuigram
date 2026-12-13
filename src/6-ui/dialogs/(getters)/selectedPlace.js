/** @type {() => DialogsSection['selectedPlace']} */
() => {
  /** @type {DialogOption | null} */
  const row = self.list.getSelectedOption();
  return row === null ? null : row.place;
};
