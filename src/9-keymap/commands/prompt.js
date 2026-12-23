/** @type {Commands} */
({
  // With nowhere to send to, the text stays in the box.
  'prompt.send': {
    title: 'Send',
    priority: 'obvious',
    run: () => {
      const place = store.chat.place;
      if (place !== null && Place.isWritable(place)) ui.messagePrompt.send();
    },
  },
  'prompt.exit': {
    title: 'Leave the message box',
    hint: 'Leave',
    priority: 'obvious',
    run: () => ui.messagePrompt.exit(),
  },
  'prompt.typeOne': { title: 'Type 1', hint: false, run: () => ui.messagePrompt.input.insertText('1') },
  'prompt.typeTwo': { title: 'Type 2', hint: false, run: () => ui.messagePrompt.input.insertText('2') },
  'prompt.attach': {
    title: 'Attach a file',
    hint: 'Attach',
    priority: 'essential',
    run: () => {
      const place = store.chat.place;
      if (place !== null && Place.isWritable(place)) navigation.select('filePicker');
    },
  },
  'prompt.paste': {
    title: 'Paste from the clipboard',
    hint: 'Paste',
    priority: 'essential',
    run: () => {
      const place = store.chat.place;
      if (place === null || !Place.isWritable(place)) return false;
      return actions.paste();
    },
  },
});
