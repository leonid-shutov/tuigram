// Two spans that share a message have no gap between them, and neither do two that both reach the
// place's newest end: then `span` takes in what the other has past either end of it. Where both have
// a message, `span` keeps its own copy.
/** @type {typeof Span.join} */
(span, other) => {
  const held = new Set(span.messages.map(Message.key));
  /** @param {ChatMessage} message */
  const isHeld = (message) => held.has(Message.key(message));
  const first = other.messages.findIndex(isHeld);
  if (first === -1 && (span.hasNewer || other.hasNewer)) return null;
  const older = first === -1 ? other.messages : other.messages.slice(0, first);
  const newer = first === -1 ? [] : other.messages.slice(other.messages.findLastIndex(isHeld) + 1);
  span.messages = [...older, ...span.messages, ...newer];
  span.hasOlder &&= other.hasOlder;
  span.hasNewer &&= other.hasNewer;
  return [...older, ...newer];
};
