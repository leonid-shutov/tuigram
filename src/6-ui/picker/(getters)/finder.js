/** @type {() => PickerSelf['finder']} */
() => (self.request !== null && 'find' in self.request ? self.request.find : null);
