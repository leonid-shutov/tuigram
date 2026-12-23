// While editing, only text: a picture would end the edit (see ui.messagePrompt.attach).
/** @type {[string, ...string[]]} */
const ANY = ['image/png', 'image/jpeg', 'text/plain'];
/** @type {[string, ...string[]]} */
const TEXT = ['text/plain'];

/** @type {Actions['paste']} */
async () => {
  const result = await Clipboard.read(ui.messagePrompt.editing === null ? ANY : TEXT);
  if (result.status === 'failed') return void ui.errors.report(Locale.t('Could not read the clipboard.'), result.error);
  if (result.status === 'unsupported') return void ui.chat.flashStatus(Locale.t('clipboard unsupported'));
  if (result.status === 'limit-exceeded') return void ui.chat.flashStatus(Locale.t('picture over 10 MB'));
  if (result.status !== 'read') return void ui.chat.flashStatus(Locale.t('nothing to paste'));

  const { mimeType, bytes } = result.representation;
  if (mimeType === 'text/plain') return void ui.messagePrompt.input.insertText(tui.decodePasteBytes(bytes));
  const { width, height } = tui.imageInfo(bytes);
  ui.messagePrompt.attach({ kind: 'photo', bytes, width, height });
};
