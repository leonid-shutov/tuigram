/** @type {typeof Bubble.borderColor} */
(message) => (message.sender.isSelf ? config.theme.selfBorder : config.theme.border);
