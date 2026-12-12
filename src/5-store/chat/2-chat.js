// `place` is the app's one record of what the chat pane shows: a chat, or a stream of posts from
// many. The store stays synchronous, and every await stays in 8-actions.
//
// A stream holds the same messages as their chats: a post changed in one changes in every place
// that has it (`replace`), so a stream never shows an older copy than its channel does.
//
// `ui.chat.render` matches bubbles to a chat's `messages` by `Message.key` and identity, so two
// rules hold: a held message is never mutated, only swapped for a new copy, and held messages never
// change order — the window only grows at either end, loses entries, or swaps one in place.
//
// `inboxUnread` is the open chat's divider. It belongs to the visit, not to the chat, so it lives
// beside `place`: taken when the chat comes into view and held until it is left, however its
// messages get read meanwhile, here or on another device.
({ place: null, inboxUnread: null, chats: new Map(), streams: { news: { messages: [] } } });
