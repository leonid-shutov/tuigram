/** @param {import('../../../../types/domain').Place} place */
const glyphOf = (place) =>
  place.kind === 'stream'
    ? Emoji.ofStream(place.stream)
    : Emoji.of(place.chatId, config.emojis.get(place.chatId) ?? null);

// Same glyph and config flag as dialogs/(public)/render.js.
/** @type {ChatSection['paintName']} */
(place, name) => {
  self.component.setTitlePart('name', config.dialogEmoji ? `${glyphOf(place)} ${name}` : name);
};
