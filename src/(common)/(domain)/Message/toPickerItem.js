// The text starts a little before the match, so one deep in a long message is still in sight.
const LEAD = 16;

/** @param {string} text @param {string} query */
const excerpt = (text, query) => {
  const at = text.toLowerCase().indexOf(query.toLowerCase());
  if (at <= LEAD) return text;
  const space = text.lastIndexOf(' ', at - LEAD);
  return `…${text.slice(space === -1 ? at - LEAD : space + 1)}`;
};

/** @type {typeof Message.toPickerItem} */
(message, query) => {
  const sender = message.sender.isSelf ? Locale.t('You') : message.sender.displayName;
  const time = message.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const text = excerpt(message.text.replace(/\s+/gu, ' '), query);
  const media = message.media.length > 0 ? Media.label(message.media[0]) : '';
  return {
    name: `${sender ?? message.chatName} · ${Day.label(message.date)}, ${time}`,
    description: [media, text].filter((part) => part !== '').join(' · '),
    value: message.id,
  };
};
