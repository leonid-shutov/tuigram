// A video on screen as a Track, once its file has opened. The caller has put `video` where it
// plays; `stop` takes it off again.
/** @type {typeof Clip.play} */
(video, file, onEnd, stop) => {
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
