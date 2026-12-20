// Back to the visit under the one on screen: from a post's comments to the post, where it was left.
// With none under it, the pane closes.
/** @type {Actions['closeChat']} */
() => {
  const left = store.chat.place;
  if (left === null) return;
  // A sound or video message plays only in the place it was started in, as in `enter`.
  actions.stopPlaying();
  // Ahead of the store, as in `enter`, so what is uncovered renders against a cleared selection.
  ui.chat.open();
  store.chat.close();
  const place = store.chat.place;
  if (place === null) {
    navigation.select('dialogs');
    ui.messagePrompt.swap(null);
    ui.chat.close();
  } else {
    ui.messagePrompt.swap(place);
    if (left.kind === 'thread') {
      ui.chat.selectMessage(Message.key(left.post));
      void actions.recountComments(left.post);
    }
    // What arrived while it was covered is read now.
    actions.readOpenChat();
  }
  actions.repaintHints();
};
