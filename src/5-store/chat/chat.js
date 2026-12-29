// A timeline is what is held of a place, kept by the place's key: a chat, a stream of posts from many,
// or a post's comments. It is held in spans, each oldest first and with no gaps. `newest` reaches the
// place's newest message, and what arrives lands there, whatever is on screen. `window` is the one on
// screen: `newest` itself, or the one laid around a message far back, which grows page by page at
// either end until it meets `newest` and the two become one.
//
// Two rules keep the gaps out. Spans join only when they share a message, or both reach the newest
// end (`Span.join`): so a page comes with the held message it was asked from. And a page lands in the
// very timeline it was asked for, which has taken in whatever arrived since: one cut or dropped
// meanwhile is another timeline by now.
//
// `visits` is the app's one record of what the chat pane shows: the last visit, over the ones Esc
// goes back to. The comments under a post open over the place the post is in; anything else starts
// the stack over. The store stays synchronous, and every await stays in actions.
//
// The same message can be in several timelines, a post in its channel's and in a stream's, so what
// changes a message (`replace`, `remove`) reaches all of them: no place shows an older copy than
// another.
//
// `ui.chat.render` matches bubbles to a window's `messages` by `Message.key` and identity, so two
// rules hold: a held message is never mutated, only swapped for a new copy, and held messages never
// change order — the window only grows at either end, loses entries, swaps one in place, or is laid
// afresh in the same order.
//
// A visit's `inboxUnread` is its divider. It belongs to the visit, not to the place: taken when the
// place comes into view and held until it is left, however its messages get read meanwhile, here or
// on another device. Its `marked` are the messages picked for an action on many, by `Message.key`:
// only ever held ones, so a message deleted takes its mark with it.
({ visits: [], timelines: new Map() });
