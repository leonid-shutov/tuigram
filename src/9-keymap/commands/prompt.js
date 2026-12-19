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
  'prompt.attach': {
    title: 'Attach a file',
    hint: 'Attach',
    priority: 'essential',
    run: () => {
      const place = store.chat.place;
      if (place !== null && Place.isWritable(place)) navigation.select('filePicker');
    },
  },
});
