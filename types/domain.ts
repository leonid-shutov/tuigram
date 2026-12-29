// The model Telegram comes in is the backend's; what follows it here is only the interface's own.
export * from '../backend/types/domain';

import type { Attachment, Dialog, Message, Place, Thread, TypingStatus } from '../backend/types/domain';

/** A message on its way out, as the message box hands it over: `text` is the caption when there is
 * an attachment, and may then be empty; `replyTo` the id of the message it answers. */
export type Outgoing = { text: string; replyTo: number | null; attachment: Attachment | null };

export type PendingMessage = Omit<Message, 'chatId' | 'chatName'> & { chatId: undefined; chatName: undefined };

/** A place with a row of its own in the chat list: anything but a thread, which opens over one. */
export type ListedPlace = Exclude<Place, Thread>;

/** Where a chat's unread messages began when it came into view, and how many Telegram counted:
 * what the unread divider marks. Messages from others past `after` are the unread ones. */
export type InboxUnread = { after: number; count: number };

/** Someone typing in the open chat, as the pane shows them: their name, or null when it has none
 * to show (the partner of a private chat, or a member the cached messages don't name). */
export type Typist = { name: string | null; status: TypingStatus };

/**
 * `marker` is the unread count or dot that starts `name`, repainted in its own colour ('' when
 * none): the theme's `unread`, or `muted` (the preview line's colour) for a muted chat.
 */
export type DialogOption = { place: ListedPlace; name: string; description: string; marker: string; isMuted: boolean };

export type LinkedDialogsHandle = {
  readonly size: number;
  find(chatId: number): Dialog | null;
  findNode(chatId: number): import('./collections').LinkedListNode<Dialog> | null;
  bump(node: import('./collections').LinkedListNode<Dialog>): void;
  unshift(dialog: Dialog): void;
  /** Add a dialog at the end of its half, pinned or not; the list mustn't have its chat yet. */
  push(dialog: Dialog): void;
  [Symbol.iterator](): Iterator<Dialog>;
};

/** A stretch of a place's messages with none missing between them, oldest first: a `Page`, or several
 * joined. `hasOlder` and `hasNewer` say whether the place goes on past either end. */
export type Span<M = Message | PendingMessage> = { messages: M[]; hasOlder: boolean; hasNewer: boolean };
