// Found by its English title too, whatever the interface language: the key that opens it is named
// after it.
/** @type {typeof Stream.toPickerItem} */
(stream) => ({
  name: Stream.title(stream),
  aliases: [Stream.TITLES[stream]],
  description: '',
  value: { kind: 'stream', stream },
});
