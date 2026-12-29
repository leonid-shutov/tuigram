// Telegram keeps a closed chat up to date, so its newest messages stay cached; anything else would go
// stale, so it goes, and each visit starts it afresh from its newest page.
/** @type {ChatStoreSelf['leave']} */
() => {
  const opened = self.opened;
  self.visits.pop();
  if (opened === null) return;
  if (opened.place.kind !== 'chat') return void self.timelines.delete(Place.key(opened.place));
  opened.window = opened.newest;
  self.trim(opened);
};
