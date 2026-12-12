self.emitter ??= new node.events.EventEmitter();

// A change to a closed chat lands silently: only what the pane shows is on screen. While a stream
// is open every change is passed on, since its posts belong to many chats.
/** @type {ChatStoreSelf['emit']} */
(event, changed) => {
  const { place } = self;
  if (place === null) return;
  if (place.kind === 'stream' || self.isOpen(changed)) self.emitter.emit(event);
};
