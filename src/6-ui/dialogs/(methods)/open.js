/** @type {DialogsSection['open']} */
() => {
  const place = self.selectedPlace;
  if (place !== null) self.emit('open', place);
};
