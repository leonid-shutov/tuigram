// A video message or a GIF plays over its thumbnail, in the picture's place and size.
/** @type {ChatSection['playVideo']} */
(key, file, audio, onEnd) => {
  const view = self.views.get(key);
  if (view === null || view.picture === null) return Promise.reject(new Error('no picture to play the video over'));
  const picture = view.picture;
  const video = Video({
    audio,
    autoplay: true,
    fit: 'fit',
    width: picture.width,
    height: picture.height,
    flexShrink: 0,
  });
  const stop = () => {
    if (view.video !== video) return;
    view.video = null;
    // A bubble gone, its message deleted, took the video with it, and has nothing to repaint.
    if (self.views.get(key) !== view) return;
    video.destroy();
    Bubble.paint(view);
  };
  view.video = video;
  view.box.add(video, view.box.getChildren().indexOf(picture) + 1);
  Bubble.paint(view);
  return Clip.play(video, file, onEnd, stop);
};
