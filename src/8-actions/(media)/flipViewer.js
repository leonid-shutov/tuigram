/** @type {Actions['flipViewer']} */
(step) => {
  ui.chat.flipSelectedAlbum(step);
  void actions.openViewer();
};
