// The video plays in the picture's place, its thumbnail back once it stops.
/** @type {ViewerSection['playVideo']} */
(file, audio, onEnd) => {
  const video = Video({ audio, autoplay: true, fit: 'fit', flexGrow: 1 });
  const stop = () => {
    if (self.video !== video) return;
    self.video = null;
    video.destroy();
    self.image.visible = true;
    self.player = '';
    self.paintBottom();
  };
  self.video = video;
  self.image.visible = false;
  self.card.add(video);
  return Clip.play(video, file, onEnd, stop);
};
