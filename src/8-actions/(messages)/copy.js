/** @type {Actions['copy']} */
(text) => {
  if (!screen.renderer.isOsc52Supported()) return void ui.chat.flashStatus(Locale.t('clipboard unsupported'));
  screen.renderer.copyToClipboardOSC52(text);
  ui.chat.flashStatus(Locale.t('copied'));
};
