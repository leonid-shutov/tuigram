// Never on screen with pictures off: Enter opens a photo in the system's viewer then.
const protocol = config.imageProtocol === 'off' ? 'blocks' : config.imageProtocol;

Image({ id: 'viewerImage', flexGrow: 1, fit: 'fit', protocol, onError: (error) => console.log('[viewer]', error) });
