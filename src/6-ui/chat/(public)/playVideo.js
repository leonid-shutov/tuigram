// A video message plays over its thumbnail, in the picture's place and size. opentui draws its
// frames in block glyphs, at the cell grid's resolution, not as a picture.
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
  /** @type {Track} */
  const track = {
    get duration() {
      return video.duration;
    },
    get position() {
      return video.currentTime;
    },
    get paused() {
      return video.paused;
    },
    pause: () => video.pause(),
    resume: async () => video.play(),
    seek: async (seconds) => {
      if (seconds >= video.duration) return void onEnd();
      video.currentTime = Math.max(seconds, 0);
    },
    stop,
  };
  view.video = video;
  view.box.add(video, view.box.getChildren().indexOf(picture) + 1);
  Bubble.paint(view);
  // The file comes last, so that what hears of it opening is there before it opens.
  return new Promise((resolve, reject) => {
    let opened = false;
    video.onReady = () => {
      opened = true;
      resolve(track);
    };
    // Once it has opened, a failure ends it as the end does; before, the caller hears of it.
    video.onError = (error) => {
      console.log('[video] failed:', error.message);
      stop();
      if (opened) onEnd();
      else reject(error);
    };
    video.onEnd = onEnd;
    video.source = file;
  });
};
