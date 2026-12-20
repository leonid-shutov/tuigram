// The thumbnail the bubble has shows at once; the photo replaces it once it is in. A video in an
// album shows its thumbnail.
/** @type {Actions['openViewer']} */
async () => {
  const message = ui.chat.selectedMessage;
  const medium = ui.chat.selectedMedium;
  if (message === null || medium === null || !Media.isImage(medium)) return;
  ui.viewer.show(message, medium, medium.thumb ?? medium.preview);
  navigation.select('viewer');
  if (medium.type !== 'photo') return;
  const cached = await Result.fromPromise(actions.cacheMedia(medium));
  // Closed, or flipped to another picture, while it downloaded.
  const shown = ui.chat.selectedMedium;
  if (navigation.selected !== 'viewer' || shown?.type !== 'photo' || shown.fileKey !== medium.fileKey) return;
  if (!cached.ok) return void ui.errors.report(Locale.t('Could not open the media.'), cached.error);
  ui.viewer.show(message, medium, cached.unwrap());
};
