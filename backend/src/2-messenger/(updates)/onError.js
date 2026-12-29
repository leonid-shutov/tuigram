/** @type {MessengerModule['onError']} */
(handler) =>
  messenger.dispatcher.onError((error) => {
    handler(error);
    return true;
  });
