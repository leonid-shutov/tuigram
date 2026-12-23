ui.filePicker.on('select', (path) => {
  navigation.select('messagePrompt');
  ui.messagePrompt.attach({ kind: 'file', path });
});
ui.filePicker.on('cancel', () => navigation.select('messagePrompt'));
ui.filePicker.on('mode', actions.repaintHints);
ui.filePicker.on('error', (error) => ui.errors.report(Locale.t('Could not read that folder.'), error));
