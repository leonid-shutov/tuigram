/** @type {MessengerSelf['isInChats']} */
(message) => message.chat.type !== 'chat' || message.chat.isMember;
