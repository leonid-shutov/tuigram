// `place` is the app's one record of what the chat pane shows: a chat, or a stream of posts from
// many. The store stays synchronous, and every await stays in 8-actions.
//
// `ui.chat.render` matches bubbles to a chat's `messages` by `Message.key` and identity, so two
// rules hold: a held message is never mutated, only swapped for a new copy, and held messages never
// change order — the window only grows at either end, loses entries, or swaps one in place.
//
// `inboxUnread` is the open chat's divider. It belongs to the visit, not to the chat, so it lives
// beside `place`: taken when the chat comes into view and held until it is left, however its
// messages get read meanwhile, here or on another device.
({ place: null, inboxUnread: null, chats: new Map() });
