/** @param {import('../../../../types/domain').Place} place */
const glyphOf = (place) => {
  if (place.kind === 'stream') return Emoji.ofStream(place.stream);
  if (place.kind === 'thread') return '💬';
  return Emoji.of(place.chatId, config.emojis.get(place.chatId) ?? null);
};

// Same glyph and config flag as dialogs/(public)/render.js.
/** @type {ChatSection['paintName']} */
(place, name) => {
  self.component.setTitlePart('name', config.dialogEmoji ? `${glyphOf(place)} ${name}` : name);
};
