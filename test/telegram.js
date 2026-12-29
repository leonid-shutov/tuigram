'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { Long, NodePlatform, TelegramClient, getMarkedPeerId, tl } = require('../bin/mtcute.js');
const { NodeCryptoProvider } = require('@mtcute/node/utils.js');

// Imported by file: the package entry point only loads under vitest (docs/MTCUTE_BUGS.md). As a
// file:// URL, since import() reads a Windows path's drive letter (`D:`) as a URL scheme.
const STUB = pathToFileURL(path.resolve(__dirname, '..', 'node_modules', '@mtcute', 'test', 'client.js')).href;

const SELF_ID = 1;
// The reactions Telegram has, with the names its apps search them by.
const REACTIONS = [
  ['❤', 'Red Heart'],
  ['👍', 'Thumbs Up'],
  ['👎', 'Thumbs Down'],
  ['🔥', 'Fire'],
  ['🎉', 'Party Popper'],
  ['😁', 'Beaming Face'],
  ['🤔', 'Thinking Face'],
  ['👏', 'Clapping Hands'],
];
const MAX_CALLS = 2000;
const LOGIN_CODE = '12345';

const peerUser = (userId) => ({ _: 'peerUser', userId });
const tlUser = ({ id, firstName, lastName, self = false, status }) => ({
  _: 'user',
  id,
  self,
  accessHash: Long.fromNumber(id),
  firstName,
  lastName,
  status,
});

// A channel moved to News is `left` and `in_news`: the account still gets its posts, but Telegram
// no longer lists it among the chats.
const tlChannel = ({ id, title, date, news }) => ({
  _: 'channel',
  id,
  accessHash: Long.fromNumber(id),
  title,
  photo: { _: 'chatPhotoEmpty' },
  date,
  broadcast: true,
  left: news || undefined,
  inNews: news || undefined,
});

/** A fake Telegram account, faked at the wire under the real client (docs/TESTING.md). `name` is
 * the account's own, which its Saved Messages chat shows. `signedIn: false` leaves the app to sign
 * in; `password` is the account's two-step verification, asked for then. */
const createTelegram = async ({ premium = false, name = 'Me', signedIn = true, password = null } = {}) => {
  const { StubTelegramClient } = await import(STUB);
  const { imageInfo } = await import('@opentui/core');
  // Each option overrides a stub default that breaks on Node or drops updates (docs/MTCUTE_BUGS.md).
  const client = new StubTelegramClient({
    disableUpdates: false,
    crypto: new NodeCryptoProvider(),
    platform: new NodePlatform(),
  });

  const self = { ...tlUser({ id: SELF_ID, firstName: name, self: true }), premium };
  const users = new Map([[SELF_ID, self]]);
  // Channels the account is in, by the id the app knows them by: -100 and then their own id.
  const channels = new Map();
  // Each chat's messages, oldest first; a chat is here once it has one. Chats are keyed by the id
  // the app knows them by: a user's own id, a channel's marked one.
  const chats = new Map();
  // Which message came last across every chat: dates are whole seconds, so they tie in a test.
  const arrival = new WeakMap();
  let arrivals = 0;
  // The chats the account archived: Telegram lists them in folder 1, out of the main list.
  const archived = new Set();
  // Muted forever: Telegram's "forever" is a date in 2038.
  const muted = new Set();
  // Pinned to the top of the main list.
  const pinned = new Set();
  // The account's own folders, as Telegram's `dialogFilter`s, in the user's order.
  const folders = [];
  // Each chat's read position: the id of the newest message the account has read in it.
  const readUpTo = new Map();
  // How far the other side has read the account's own messages, by chat.
  const seenUpTo = new Map();
  // Each chat's deleted messages, in the order they went: `{ message, forEveryone }`.
  const deletions = new Map();
  const unanswered = [];
  // Every method the app called, in order.
  const calls = [];
  let callCount = 0;
  // While set, a sent message gets no answer until it settles: `holdSends` keeps it pending.
  let sendsHeld = null;
  // Methods whose answers, made when asked, reach the app only once the promise settles:
  // `holdAnswers` keeps them in flight.
  const answersHeld = new Map();
  let nextUserId = 100;
  let nextChannelId = 1000;
  // Whether Telegram takes the app's session, and whether the QR code was scanned and approved.
  let isSignedIn = signedIn;
  let isScanned = false;
  // The app keys Telegram does not accept, by api_id, and the one the app's last client came with.
  const refusedKeys = new Set();
  let keyInUse = null;

  // Signed in, or mtcute drops every update (docs/MTCUTE_BUGS.md).
  await client.prepare();
  if (signedIn) {
    await client.storage.self.store({ userId: SELF_ID, isBot: false, isPremium: premium, usernames: [] });
  }
  // The proof of a password mtcute sends is a computation on it (SRP): here, the password itself.
  client.computeSrpParams = async (_request, attempted) => ({ _: 'inputCheckPasswordSRP', attempted });
  // Known to the stub too, so an update about the account's own message can name its sender.
  await client.registerPeers(self);

  const allUsers = () => [...users.values()];
  const allChannels = () => [...channels.values()];
  const peerOf = (chatId) =>
    channels.has(chatId) ? { _: 'peerChannel', channelId: channels.get(chatId).id } : peerUser(chatId);
  const inputPeerOf = (chatId) =>
    channels.has(chatId)
      ? { _: 'inputPeerChannel', channelId: channels.get(chatId).id, accessHash: channels.get(chatId).accessHash }
      : { _: 'inputPeerUser', userId: chatId, accessHash: Long.fromNumber(chatId) };
  const historyOf = (chatId) => chats.get(chatId) ?? [];
  // A page as Telegram cuts it from `messages`, oldest first: newest first, from the first message
  // older than `offsetId` (the newest when it is 0), moved `addOffset` places toward the newest.
  // Moved past the newest, the page starts there and comes back that much shorter.
  const fromOffset = (messages, offsetId, addOffset, limit) => {
    const newestFirst = messages.toReversed();
    const older = offsetId === 0 ? 0 : newestFirst.findIndex(({ id }) => id < offsetId);
    const start = (older === -1 ? newestFirst.length : older) + addOffset;
    return newestFirst.slice(Math.max(0, start), Math.max(0, start + limit));
  };
  const lastOf = (chatId) => historyOf(chatId).at(-1);
  const unreadIn = (chatId) =>
    historyOf(chatId).filter((message) => !message.out && message.id > (readUpTo.get(chatId) ?? 0)).length;
  // A `maxId` of 0 reads the whole chat, as on Telegram.
  const markRead = (chatId, maxId = 0) => {
    const newest = lastOf(chatId)?.id ?? 0;
    readUpTo.set(chatId, maxId === 0 ? newest : maxId);
  };

  // Each sent file's bytes, by its document id.
  const files = new Map();
  let nextFileId = 1;

  // `replyTo` is the id of the message it replies to, in the same chat.
  // `forwardedFrom` is the original's header, when it is a forwarded copy.
  // `media` is a raw TL `MessageMedia`, such as the document `fileMedia` makes.
  // `entities` are raw TL `MessageEntity`s, such as `{ _: 'messageEntityUrl', offset, length }`.
  // `comments` is how many comments a post has, for a channel with a discussion group.
  // `from` is the sender's id, for a group's message: without one, a channel's message is a post.
  // `date` is in seconds; without one, the message is sent now.
  // A channel numbers its posts on its own, from 1, while private chats share one count, as on
  // Telegram: so two channels' posts can share an id.
  const addMessage = (
    chatId,
    text,
    {
      out = false,
      replyTo = null,
      forwardedFrom = null,
      media = null,
      entities = null,
      comments = null,
      groupedId = null,
      from = null,
      date = null,
    } = {},
  ) => {
    const isChannel = channels.has(chatId);
    // A channel's post is the channel's, with no sender of its own.
    const isPost = isChannel && from === null;
    const message = {
      _: 'message',
      id: isChannel ? client.getNextMessageId(chatId) : client.getNextMessageId(),
      out,
      post: isPost || undefined,
      peerId: peerOf(chatId),
      fromId: isPost ? undefined : peerUser(from ?? (out ? SELF_ID : chatId)),
      date: date ?? client.getNextDate(),
      message: text,
      replyTo: replyTo === null ? undefined : { _: 'messageReplyHeader', replyToMsgId: replyTo },
      fwdFrom: forwardedFrom ?? undefined,
      media: media ?? undefined,
      entities: entities ?? undefined,
      groupedId: groupedId === null ? undefined : Long.fromNumber(groupedId),
      replies:
        comments === null ? undefined : { _: 'messageReplies', comments: true, replies: comments, repliesPts: 0 },
    };
    arrivals += 1;
    arrival.set(message, arrivals);
    if (chats.has(chatId)) chats.get(chatId).push(message);
    else chats.set(chatId, [message]);
    return message;
  };

  // Who reacted to each message: by user id, their emoji in the order they chose them. Telegram
  // counts them up into the message's `reactions`.
  const reactors = new WeakMap();

  // What each chat lets its members react with, as Telegram's `ChatReactions`; any, unless said.
  const allowedReactions = new Map();
  const allowedIn = (chatId) => allowedReactions.get(chatId) ?? { _: 'chatReactionsAll' };
  const takes = (chatId, emoji) => {
    const allowed = allowedIn(chatId);
    if (allowed._ === 'chatReactionsSome') return allowed.reactions.some(({ emoticon }) => emoticon === emoji);
    return allowed._ === 'chatReactionsAll';
  };

  // Telegram keeps an album's reactions on its first part, whichever part they were given to.
  const reactedPart = (chatId, message) => {
    if (message.groupedId === undefined) return message;
    return historyOf(chatId).find(({ groupedId }) => groupedId !== undefined && groupedId.eq(message.groupedId));
  };

  // Most given first, as Telegram orders them. The account's own carry the order it chose them in,
  // unless `min`: the set Telegram sends everyone alike leaves out whose they are.
  const reactionsOf = (message, { min = false } = {}) => {
    const counts = new Map();
    const byUser = reactors.get(message);
    for (const emojis of byUser.values()) {
      for (const emoji of emojis) counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
    }
    const own = byUser.get(SELF_ID) ?? [];
    const results = [...counts]
      .toSorted(([, a], [, b]) => b - a)
      .map(([emoticon, count]) => ({
        _: 'reactionCount',
        reaction: { _: 'reactionEmoji', emoticon },
        count,
        chosenOrder: min || !own.includes(emoticon) ? undefined : own.indexOf(emoticon),
      }));
    return { _: 'messageReactions', min: min || undefined, results };
  };

  const withText = (chatId, text) => historyOf(chatId).find((message) => message.message === text);

  // How Telegram tells of new reactions: a private chat by a hidden edit of the message; a channel
  // or a group by the new counts, which say which reactions are the account's only to the account.
  const reactionsUpdate = (chatId, message, { min }) =>
    channels.has(chatId)
      ? {
          _: 'updateMessageReactions',
          peer: peerOf(chatId),
          msgId: message.id,
          reactions: reactionsOf(message, { min }),
        }
      : { _: 'updateEditMessage', message, pts: client.getNextPts(), ptsCount: 1 };

  // `userId`'s reactions to the message are now `emojis`, all of theirs: none takes them back. The
  // message carries the new counts, as the account sees them.
  const setReactions = (chatId, target, userId, emojis) => {
    const message = reactedPart(chatId, target);
    const byUser = reactors.get(message) ?? new Map();
    if (emojis.length === 0) byUser.delete(userId);
    else byUser.set(userId, emojis);
    reactors.set(message, byUser);
    message.reactions = reactionsOf(message);
    return message;
  };

  // Each channel post with comments, linked to its copy in the discussion group the thread starts
  // from, and every thread read mark the app sent.
  const threads = [];
  const threadReads = [];
  // A thread is the root's direct answers, and the answers to those, which name the root as their top.
  const repliesIn = (groupId, rootId) =>
    historyOf(groupId).filter(
      ({ replyTo }) => replyTo !== undefined && (replyTo.replyToTopId ?? replyTo.replyToMsgId) === rootId,
    );

  // A comment by the user in the thread from `rootId`, or with `answering` an answer to another
  // comment there. The post counts it.
  const addComment = (groupId, rootId, userId, text, answering = rootId) => {
    const message = addMessage(groupId, text, { from: userId, replyTo: answering });
    if (answering !== rootId) message.replyTo.replyToTopId = rootId;
    for (const { channelId, postId } of threads.filter((thread) => thread.rootId === rootId)) {
      historyOf(channelId).find(({ id }) => id === postId).replies.replies += 1;
    }
    return message;
  };

  // The account's message in a group. Telegram puts an answer to a comment in the comment's thread
  // on its own, and a group that takes only its members' messages refuses anyone else's.
  const writeInGroup = (chatId, text, replyTo, media = null) => {
    const group = channels.get(chatId);
    if (group.left && group.joinToSend) throw new tl.RpcError(403, 'CHAT_GUEST_SEND_FORBIDDEN');
    const replyToId = replyTo?.replyToMsgId ?? null;
    const message = addMessage(chatId, text, { out: true, from: SELF_ID, replyTo: replyToId, media });
    const answered = historyOf(chatId).find(({ id }) => id === message.replyTo?.replyToMsgId);
    if (answered?.replyTo !== undefined) {
      message.replyTo.replyToTopId = answered.replyTo.replyToTopId ?? answered.replyTo.replyToMsgId;
    }
    const update = { _: 'updateNewChannelMessage', message, pts: client.getNextPts(chatId), ptsCount: 1 };
    return client.createStubUpdates({ updates: [update], peers: [chatId, SELF_ID] });
  };

  // A document on the account's own data centre, so mtcute fetches it over the main connection.
  // A `name` of null sends it with no file name, as a camera's video comes.
  // `attributes` are any more the document carries, such as the audio one a voice message has.
  const fileMedia = ({ name, mimeType, bytes, attributes: extra = [] }) => {
    const id = nextFileId++;
    files.set(id, bytes);
    const named = name === null ? [] : [{ _: 'documentAttributeFilename', fileName: name }];
    const attributes = [...named, ...extra];
    return {
      _: 'messageMediaDocument',
      document: {
        _: 'document',
        id: Long.fromNumber(id),
        accessHash: Long.fromNumber(id),
        fileReference: new Uint8Array(0),
        date: client.getNextDate(),
        mimeType,
        size: bytes.length,
        dcId: client.dcId ?? 2,
        attributes,
      },
    };
  };

  // A photo: `bytes` the JPEG itself, `thumb` the smaller one the chat shows.
  const photoMedia = ({ bytes, thumb, width, height }) => {
    const id = nextFileId++;
    files.set(`${id}:x`, thumb);
    files.set(`${id}:y`, bytes);
    const sizes = [
      { _: 'photoSize', type: 'x', w: width / 2, h: height / 2, size: thumb.length },
      { _: 'photoSize', type: 'y', w: width, h: height, size: bytes.length },
    ];
    const photo = {
      _: 'photo',
      id: Long.fromNumber(id),
      accessHash: Long.fromNumber(id),
      fileReference: new Uint8Array(0),
      date: client.getNextDate(),
      sizes,
      dcId: client.dcId ?? 2,
    };
    return { _: 'messageMediaPhoto', photo };
  };

  // Each upload's parts, by its file id, as mtcute sends them before the message that names it.
  const uploads = new Map();
  const uploaded = (inputFile) => Buffer.concat(uploads.get(inputFile.id.toString()));
  // What Telegram makes of an uploaded medium: a photo it sizes itself, or a document as sent.
  const uploadedMedia = (media) => {
    const bytes = uploaded(media.file);
    if (media._ === 'inputMediaUploadedPhoto') {
      const { width, height } = imageInfo(bytes);
      return photoMedia({ bytes, thumb: bytes, width, height });
    }
    const name = media.attributes.find(({ _ }) => _ === 'documentAttributeFilename')?.fileName ?? null;
    return fileMedia({ name, mimeType: media.mimeType, bytes });
  };

  const dialogOf = (chatId) => ({
    _: 'dialog',
    peer: peerOf(chatId),
    topMessage: lastOf(chatId).id,
    pinned: pinned.has(chatId) || undefined,
    readInboxMaxId: readUpTo.get(chatId) ?? 0,
    readOutboxMaxId: seenUpTo.get(chatId) ?? 0,
    unreadCount: unreadIn(chatId),
    unreadMentionsCount: 0,
    unreadReactionsCount: 0,
    unreadPollVotesCount: 0,
    notifySettings: muted.has(chatId)
      ? { _: 'peerNotifySettings', muteUntil: 2 ** 31 - 1 }
      : { _: 'peerNotifySettings' },
    // A channel's dialog carries where its own update sequence stands.
    pts: channels.has(chatId) ? client.getMessageBox(chatId).pts : undefined,
    folderId: archived.has(chatId) ? 1 : 0,
  });

  // A code or a QR code was right: with two-step verification on, the password is still to come.
  const passFirstStep = () => {
    if (password !== null) throw new tl.RpcError(401, 'SESSION_PASSWORD_NEEDED');
    isSignedIn = true;
    return { _: 'auth.authorization', user: self };
  };

  const answers = {
    'users.getUsers': ({ id }) =>
      id
        .map((input) => {
          if (input._ !== 'inputUserSelf') return users.get(input.userId);
          if (!isSignedIn) throw new tl.RpcError(401, 'AUTH_KEY_UNREGISTERED');
          return self;
        })
        .filter(Boolean),
    // The QR code to scan, or once `scanQr` has, the end of the sign-in.
    'auth.exportLoginToken': () => {
      if (isScanned) return { _: 'auth.loginTokenSuccess', authorization: passFirstStep() };
      return { _: 'auth.loginToken', expires: Math.floor(Date.now() / 1000) + 30, token: new Uint8Array([1, 2, 3]) };
    },
    'auth.sendCode': () => ({
      _: 'auth.sentCode',
      type: { _: 'auth.sentCodeTypeApp', length: LOGIN_CODE.length },
      phoneCodeHash: 'hash',
    }),
    'auth.signIn': ({ phoneCode }) => {
      if (phoneCode !== LOGIN_CODE) throw new tl.RpcError(400, 'PHONE_CODE_INVALID');
      return passFirstStep();
    },
    'account.getPassword': () => ({ _: 'account.password', hasPassword: true }),
    'auth.checkPassword': ({ password: { attempted } }) => {
      if (attempted !== password) throw new tl.RpcError(400, 'PASSWORD_HASH_INVALID');
      isSignedIn = true;
      return { _: 'auth.authorization', user: self };
    },
    'auth.logOut': async () => {
      // As any call to the real Telegram does; mtcute's own part of signing out needs it.
      await client.connect();
      isSignedIn = false;
      return { _: 'auth.loggedOut' };
    },
    'updates.getState': () => ({
      _: 'updates.state',
      pts: 0,
      qts: 0,
      date: client.getNextDate(),
      seq: 0,
      unreadCount: 0,
    }),
    'updates.getDifference': () => ({ _: 'updates.differenceEmpty', date: client.getNextDate(), seq: 0 }),
    // What mtcute asks of a channel it was told is open, on and on until it is closed: here, never
    // anything new, which comes pushed instead.
    'updates.getChannelDifference': ({ channel }) => ({
      _: 'updates.channelDifferenceEmpty',
      final: true,
      pts: client.getMessageBox(getMarkedPeerId(channel)).pts,
      timeout: 30,
    }),
    'messages.getPeerDialogs': ({ peers }) => {
      const chatIds = peers.map(({ peer }) => getMarkedPeerId(peer));
      return {
        _: 'messages.peerDialogs',
        dialogs: chatIds.map(dialogOf),
        messages: chatIds.map(lastOf),
        chats: allChannels(),
        users: allUsers(),
        state: { _: 'updates.state', pts: 0, qts: 0, date: client.getNextDate(), seq: 0, unreadCount: 0 },
      };
    },
    // A post's views, forwards and comments; only the comments are kept here.
    'messages.getMessagesViews': ({ peer, id: ids }) => {
      const history = historyOf(getMarkedPeerId(peer));
      return {
        _: 'messages.messageViews',
        views: ids.map((id) => ({ _: 'messageViews', replies: history.find((post) => post.id === id)?.replies })),
        chats: allChannels(),
        users: allUsers(),
      };
    },
    'messages.getDialogFilters': () => ({ _: 'messages.dialogFilters', filters: folders }),
    // Every dialog fits on the first page, so any later page (one with an offset) is empty.
    // Telegram splits the archive from the main list with `folderId`: 1 for the archive, 0 for the rest.
    'messages.getDialogs': ({ offsetId, folderId }) => {
      // A chat whose every message was deleted drops out of the list, as on Telegram.
      const inFolder = (chatId) => folderId === undefined || (folderId === 1) === archived.has(chatId);
      const isListed = (chatId) => historyOf(chatId).length > 0 && !channels.get(chatId)?.left;
      const listed = [...chats.keys()].filter((chatId) => isListed(chatId) && inFolder(chatId));
      // Pinned chats first, as Telegram lists them, then the newest.
      const order = (a, b) => pinned.has(b) - pinned.has(a) || arrival.get(lastOf(b)) - arrival.get(lastOf(a));
      const page = offsetId === 0 ? listed.toSorted(order) : [];
      return {
        _: 'messages.dialogs',
        dialogs: page.map(dialogOf),
        messages: page.map(lastOf),
        chats: allChannels(),
        users: allUsers(),
      };
    },
    'messages.getHistory': ({ peer, offsetId, addOffset, limit }) => {
      const history = historyOf(getMarkedPeerId(peer));
      return {
        _: 'messages.messages',
        messages: fromOffset(history, offsetId, addOffset, limit),
        chats: allChannels(),
        users: allUsers(),
      };
    },
    // Telegram matches whole words, whatever their case; a piece of a word is close enough here. In a
    // thread (`topMsgId`) it searches only the replies under the root.
    'messages.search': ({ peer, q, offsetId, limit, topMsgId }) => {
      const chatId = getMarkedPeerId(peer);
      const pool = topMsgId === undefined ? historyOf(chatId) : repliesIn(chatId, topMsgId);
      const matching = pool.filter(({ message }) => message.toLowerCase().includes(q.toLowerCase()));
      return {
        _: 'messages.messagesSlice',
        count: matching.length,
        messages: fromOffset(matching, offsetId, 0, limit),
        topics: [],
        chats: allChannels(),
        users: allUsers(),
      };
    },
    // Telegram's News feed: every channel's posts, newest first, below `offsetPosition` when there
    // is one (the position of the oldest post the app has), `limit` at a time.
    // News is Premium's: Telegram refuses the feed to everyone else, with this very error.
    'feed.getFeed': ({ offsetPosition, limit }) => {
      if (!premium) throw new tl.RpcError(403, 'PREMIUM_ACCOUNT_REQUIRED');
      const posts = allChannels()
        .filter(({ broadcast }) => broadcast)
        .flatMap((channel) => historyOf(getMarkedPeerId(channel.id, 'channel')))
        .toSorted((a, b) => arrival.get(b) - arrival.get(a));
      const isAtOffset = (post) =>
        post.id === offsetPosition.id && getMarkedPeerId(post.peerId) === getMarkedPeerId(offsetPosition.peer);
      const below = offsetPosition === undefined ? posts : posts.slice(posts.findIndex(isAtOffset) + 1);
      return { _: 'feed.feedMessages', messages: below.slice(0, limit), chats: allChannels(), users: allUsers() };
    },
    // In a private chat Telegram confirms a sent message with this short update, which mtcute
    // rebuilds the message from.
    'messages.sendMessage': ({ peer, message, replyTo }) => {
      if (peer._ === 'inputPeerChannel') return writeInGroup(getMarkedPeerId(peer), message, replyTo);
      const sent = addMessage(peer.userId, message, { out: true, replyTo: replyTo?.replyToMsgId ?? null });
      return {
        _: 'updateShortSentMessage',
        out: true,
        id: sent.id,
        date: sent.date,
        pts: client.getNextPts(),
        ptsCount: 1,
      };
    },
    'upload.saveFilePart': ({ fileId, filePart, bytes }) => {
      const parts = uploads.get(fileId.toString()) ?? [];
      parts[filePart] = bytes;
      uploads.set(fileId.toString(), parts);
      return true;
    },
    // A medium with `message` as its caption. Unlike a text, Telegram answers with the message whole.
    'messages.sendMedia': ({ peer, media, message: text, replyTo }) => {
      const medium = uploadedMedia(media);
      if (peer._ === 'inputPeerChannel') return writeInGroup(getMarkedPeerId(peer), text, replyTo, medium);
      const sent = addMessage(peer.userId, text, { out: true, replyTo: replyTo?.replyToMsgId ?? null, media: medium });
      const update = { _: 'updateNewMessage', message: sent, pts: client.getNextPts(), ptsCount: 1 };
      return client.createStubUpdates({ updates: [update], peers: [peer.userId, SELF_ID] });
    },
    'messages.editMessage': ({ peer, id, message: text }) => {
      const chatId = getMarkedPeerId(peer);
      const edited = historyOf(chatId).find((message) => message.id === id);
      edited.message = text;
      edited.editDate = client.getNextDate();
      const update = channels.has(chatId)
        ? { _: 'updateEditChannelMessage', message: edited, pts: client.getNextPts(chatId), ptsCount: 1 }
        : { _: 'updateEditMessage', message: edited, pts: client.getNextPts(), ptsCount: 1 };
      return client.createStubUpdates({ updates: [update], peers: [chatId, SELF_ID] });
    },
    // No chat in the request: in private chats a message id is unique to the account. `revoke`
    // deletes it for the other side too.
    'messages.deleteMessages': ({ id: ids, revoke }) => {
      for (const [userId, history] of chats) {
        const gone = history.filter((message) => ids.includes(message.id));
        if (gone.length === 0) continue;
        chats.set(
          userId,
          history.filter((message) => !ids.includes(message.id)),
        );
        const log = deletions.get(userId) ?? [];
        deletions.set(userId, [...log, ...gone.map((message) => ({ message, forEveryone: Boolean(revoke) }))]);
      }
      return { _: 'messages.affectedMessages', pts: client.getNextPts(0, ids.length), ptsCount: ids.length };
    },
    // A supergroup's or a channel's messages go for everyone, on the chat's own update sequence.
    'channels.deleteMessages': ({ channel, id: ids }) => {
      const chatId = getMarkedPeerId(channel);
      const history = historyOf(chatId);
      const gone = history.filter((message) => ids.includes(message.id));
      chats.set(
        chatId,
        history.filter((message) => !ids.includes(message.id)),
      );
      const log = deletions.get(chatId) ?? [];
      deletions.set(chatId, [...log, ...gone.map((message) => ({ message, forEveryone: true }))]);
      return { _: 'messages.affectedMessages', pts: client.getNextPts(chatId, ids.length), ptsCount: ids.length };
    },
    // Telegram answers with a new message in the target chat for each one forwarded, carrying the
    // original's sender and date, unless `dropAuthor` asks for a plain copy.
    // From a private chat or a channel, into a private chat. A post is credited to its channel.
    'messages.forwardMessages': ({ fromPeer, toPeer, id: ids, dropAuthor }) => {
      const fromChatId = getMarkedPeerId(fromPeer);
      const originals = historyOf(fromChatId).filter((message) => ids.includes(message.id));
      const updates = originals.map((original) => {
        const header = { _: 'messageFwdHeader', fromId: original.fromId ?? original.peerId, date: original.date };
        const forwardedFrom = dropAuthor ? null : header;
        const message = addMessage(toPeer.userId, original.message, { out: true, forwardedFrom });
        return { _: 'updateNewMessage', message, pts: client.getNextPts(), ptsCount: 1 };
      });
      const senders = originals.flatMap(({ fromId }) => (fromId === undefined ? [] : [fromId.userId]));
      return client.createStubUpdates({ updates, peers: [toPeer.userId, SELF_ID, fromChatId, ...senders] });
    },
    // The account's whole set of reactions to the message, in place of the one before. Telegram
    // refuses one the chat doesn't take (a custom emoji, here: the fake has none), and more than the
    // account may give: one, or three with Premium.
    'messages.sendReaction': ({ peer, msgId, reaction = [] }) => {
      const chatId = getMarkedPeerId(peer);
      const emojis = reaction.map(({ emoticon }) => emoticon);
      if (!emojis.every((emoji) => emoji !== undefined && takes(chatId, emoji))) {
        throw new tl.RpcError(400, 'REACTION_INVALID');
      }
      if (emojis.length > (premium ? 3 : 1)) throw new tl.RpcError(400, 'REACTIONS_TOO_MANY');
      const target = historyOf(chatId).find((message) => message.id === msgId);
      const message = setReactions(chatId, target, SELF_ID, emojis);
      const update = reactionsUpdate(chatId, message, { min: false });
      return client.createStubUpdates({ updates: [update], peers: [chatId, SELF_ID] });
    },
    'messages.getAvailableReactions': () => ({
      _: 'messages.availableReactions',
      hash: 1,
      reactions: REACTIONS.map(([reaction, title]) => ({ _: 'availableReaction', reaction, title })),
    }),
    // Only what the app reads of a channel's or a group's full info: its reactions.
    'channels.getFullChannel': ({ channel }) => {
      const chatId = getMarkedPeerId(channel.channelId, 'channel');
      return {
        _: 'messages.chatFull',
        fullChat: { _: 'channelFull', id: channel.channelId, availableReactions: allowedIn(chatId) },
        chats: allChannels(),
        users: allUsers(),
      };
    },
    // The limits Telegram tells its apps of, as its JSON.
    'help.getAppConfig': () => {
      const number = (key, value) => ({ _: 'jsonObjectValue', key, value: { _: 'jsonNumber', value } });
      const values = [number('reactions_user_max_default', 1), number('reactions_user_max_premium', 3)];
      return { _: 'help.appConfig', hash: 1, config: { _: 'jsonObject', value: values } };
    },
    // A document's bytes, `limit` at a time from `offset`; a short part tells mtcute it has them all.
    'upload.getFile': ({ location, offset, limit }) => {
      const id = location.id.toNumber();
      const bytes = files.get(location._ === 'inputPhotoFileLocation' ? `${id}:${location.thumbSize}` : id);
      const from = Number(offset);
      return {
        _: 'upload.file',
        type: { _: 'storage.filePartial' },
        mtime: 0,
        bytes: bytes.subarray(from, from + limit),
      };
    },
    'messages.readHistory': ({ peer, maxId }) => {
      markRead(peer.userId, maxId);
      return { _: 'messages.affectedMessages', pts: client.getNextPts(), ptsCount: 1 };
    },
    // A channel is read through its own method, which answers with no update sequence to keep.
    'channels.readHistory': ({ channel, maxId }) => {
      markRead(getMarkedPeerId(channel), maxId);
      return true;
    },
    // The copy of the post the thread starts from, and the reader's place in it: Telegram counts
    // all of a thread never read as unread, and gives it no read mark.
    'messages.getDiscussionMessage': ({ peer, msgId }) => {
      const thread = threads.find(({ channelId, postId }) => channelId === getMarkedPeerId(peer) && postId === msgId);
      if (thread === undefined) throw new tl.RpcError(400, 'MSG_ID_INVALID');
      const root = historyOf(thread.groupId).find(({ id }) => id === thread.rootId);
      return {
        _: 'messages.discussionMessage',
        messages: [root],
        unreadCount: repliesIn(thread.groupId, thread.rootId).length,
        chats: allChannels(),
        users: allUsers(),
      };
    },
    // Newest first, without the root, as Telegram answers.
    'messages.getReplies': ({ peer, msgId, offsetId, addOffset, limit }) => {
      const replies = repliesIn(getMarkedPeerId(peer), msgId);
      return {
        _: 'messages.channelMessages',
        pts: 1,
        count: replies.length,
        messages: fromOffset(replies, offsetId, addOffset, limit),
        topics: [],
        chats: allChannels(),
        users: allUsers(),
      };
    },
    'messages.readDiscussion': ({ msgId, readMaxId }) => {
      threadReads.push({ rootId: msgId, upTo: readMaxId });
      return true;
    },
    // Private chats share one count, so an id names one message across all of them. mtcute asks
    // for an album's neighbourhood of ids this way to collect its parts.
    'messages.getMessages': ({ id }) => {
      const held = [...chats].flatMap(([chatId, history]) => (channels.has(chatId) ? [] : history));
      return {
        _: 'messages.messages',
        messages: id.map(
          (input) => held.find((message) => message.id === input.id) ?? { _: 'messageEmpty', id: input.id },
        ),
        chats: allChannels(),
        users: allUsers(),
      };
    },
    'channels.getMessages': ({ channel, id }) => {
      const history = historyOf(getMarkedPeerId(channel));
      return {
        _: 'messages.messages',
        messages: id.map(
          (input) => history.find((message) => message.id === input.id) ?? { _: 'messageEmpty', id: input.id },
        ),
        chats: allChannels(),
        users: allUsers(),
      };
    },
  };
  // Replaces the stub's own `call`, under which a method with no answer hangs instead of failing.
  client.call = async (request) => {
    callCount += 1;
    // Answer on a later turn, as a real server does, or a paging loop starves every timer
    // (docs/MTCUTE_BUGS.md, `iterDialogs`).
    await new Promise(setImmediate);
    // In the turn it is answered in: once a test sees a call here, what comes later isn't in the answer.
    calls.push(request._);
    if (request._ === 'messages.sendMessage' || request._ === 'messages.sendMedia') await sendsHeld;
    if (callCount > MAX_CALLS) throw new Error(`fake Telegram: over ${MAX_CALLS} calls, last ${request._}`);
    if (refusedKeys.has(keyInUse)) throw new tl.RpcError(400, 'API_ID_INVALID');
    if (!Object.hasOwn(answers, request._)) {
      unanswered.push(request._);
      throw new Error(`fake Telegram has no answer for ${request._}`);
    }
    const answer = answers[request._](request);
    await answersHeld.get(request._);
    return answer;
  };

  return {
    /** The stub mtcute's `TelegramClient` runs on. */
    client,
    /** The world's `telegram.Client`: mtcute on this fake. src/ passes it the options for a real
     * connection (key, session file, proxy); it looks only at whose key it is. */
    Client: class extends TelegramClient {
      constructor({ apiId }) {
        super({ client });
        keyInUse = apiId;
      }

      // The stub is every client's connection here, and the app makes a new client after a refused
      // key: that one goes quiet, as if closed, and the stub stays up.
      destroy() {
        if (!refusedKeys.has(keyInUse)) return super.destroy();
        this.onUpdate.clear();
        this.onRawUpdate.clear();
        return Promise.resolve();
      }
    },
    unanswered,
    calls,
    /** The code Telegram sends to sign in with. */
    loginCode: LOGIN_CODE,
    /** Whether Telegram takes the app's session. */
    isSignedIn: () => isSignedIn,
    // Telegram does not accept the app key with this api_id.
    refuseKey: (apiId) => void refusedKeys.add(apiId),
    // The session is ended from another device: the app still has it, Telegram no longer takes it.
    revoke: () => void (isSignedIn = false),
    // The QR code the app shows is scanned and approved on another device.
    scanQr: () => {
      isScanned = true;
      const update = { _: 'updateLoginToken' };
      client.onServerUpdate.emit({ _: 'updateShort', update, date: client.getNextDate() });
    },
    /** The account's own id: a message's `from` in a group, when the account sent it. */
    self: SELF_ID,

    // `status` is a raw TL `UserStatus`, such as `{ _: 'userStatusOnline', expires }`.
    user: async ({ firstName, lastName, status }) => {
      const user = tlUser({ id: nextUserId++, firstName, lastName, status });
      users.set(user.id, user);
      await client.registerPeers(user);
      return user.id;
    },

    message: (userId, text, options) => void addMessage(userId, text, options),

    // A file in the chat, with `text` as its caption: `{ name, mimeType, bytes }`, `bytes` a Buffer.
    file: (userId, text, file, options) => void addMessage(userId, text, { ...options, media: fileMedia(file) }),

    // A voice message, recorded as Ogg Opus: `bytes` a Buffer, `duration` in seconds.
    voice: (userId, { bytes, duration }, options) => {
      const attributes = [{ _: 'documentAttributeAudio', voice: true, duration }];
      const media = fileMedia({ name: null, mimeType: 'audio/ogg', bytes, attributes });
      addMessage(userId, '', { ...options, media });
    },

    // A round video message, as Telegram records one: an MP4 `bytes`, `size` pixels square,
    // `duration` in seconds.
    roundVideo: (userId, { bytes, duration, size }, options) => {
      const attributes = [{ _: 'documentAttributeVideo', roundMessage: true, duration, w: size, h: size }];
      const media = fileMedia({ name: null, mimeType: 'video/mp4', bytes, attributes });
      addMessage(userId, '', { ...options, media });
    },

    // A photo: `bytes` the JPEG itself, `thumb` the smaller one the chat shows, both Buffers.
    // Photos sharing a `groupedId` make an album.
    photo: (userId, { bytes, thumb, width, height, caption = '', groupedId = null }, options) => {
      const media = photoMedia({ bytes, thumb, width, height });
      addMessage(userId, caption, { ...options, groupedId, media });
    },

    // A video, not a video message: an MP4 `bytes`, `width` by `height` pixels, `duration` in seconds.
    video: (userId, { bytes, duration, width, height, mimeType = 'video/mp4' }, options) => {
      const attributes = [{ _: 'documentAttributeVideo', duration, w: width, h: height }];
      const media = fileMedia({ name: 'video.mp4', mimeType, bytes, attributes });
      addMessage(userId, '', { ...options, media });
    },

    // A GIF as Telegram sends one: a silent MP4, `bytes` a Buffer, `duration` in seconds. `legacy`,
    // a GIF file itself, as old clients sent them.
    gif: (userId, { bytes, duration, width, height, legacy = false }, options) => {
      const size = legacy
        ? { _: 'documentAttributeImageSize', w: width, h: height }
        : { _: 'documentAttributeVideo', nosound: true, duration, w: width, h: height };
      const attributes = [size, { _: 'documentAttributeAnimated' }];
      const name = legacy ? 'animation.gif' : 'animation.mp4';
      const media = fileMedia({ name, mimeType: legacy ? 'image/gif' : 'video/mp4', bytes, attributes });
      addMessage(userId, '', { ...options, media });
    },

    // An audio file, such as a song: `bytes` a Buffer, `duration` in seconds.
    audio: (userId, { bytes, duration, mimeType, name, title = null, performer = null }, options) => {
      const attributes = [{ _: 'documentAttributeAudio', voice: false, duration, title, performer }];
      const media = fileMedia({ name, mimeType, bytes, attributes });
      addMessage(userId, '', { ...options, media });
    },

    // A broadcast channel the account follows, among its chats or, with `news`, moved to News.
    // Resolves to its id as the app knows it.
    channel: async ({ title, news = false }) => {
      const channel = tlChannel({ id: nextChannelId++, title, date: client.getNextDate(), news });
      const chatId = getMarkedPeerId(channel.id, 'channel');
      channels.set(chatId, channel);
      await client.registerPeers(channel);
      return chatId;
    },

    // A supergroup the account hasn't joined, as a channel's discussion group usually is: so it is
    // not among the chats; `joined`, it is. With `joinToSend`, only its members may write in it.
    // Resolves to its id as the app knows it.
    group: async ({ title, joined = false, joinToSend = false }) => {
      const group = { ...tlChannel({ id: nextChannelId++, title, date: client.getNextDate() }) };
      Object.assign(group, { broadcast: undefined, megagroup: true, left: !joined || undefined, joinToSend });
      const chatId = getMarkedPeerId(group.id, 'channel');
      channels.set(chatId, group);
      await client.registerPeers(group);
      return chatId;
    },

    // The channel's newest post gets comments in the group, under a copy of it there. Resolves to
    // that copy's id: the thread's root.
    discuss: (channelId, groupId) => {
      const post = lastOf(channelId);
      const root = addMessage(groupId, post.message, {
        forwardedFrom: { _: 'messageFwdHeader', fromId: peerOf(channelId), date: post.date, channelPost: post.id },
      });
      // Not a post: the group's own message, sent in the channel's name.
      root.post = undefined;
      root.fromId = peerOf(channelId);
      post.replies = { _: 'messageReplies', comments: true, replies: 0, repliesPts: 0 };
      threads.push({ channelId, postId: post.id, groupId, rootId: root.id });
      return root.id;
    },

    // A comment already in the thread, as `addComment` makes it. Resolves to the comment's id.
    comment: (groupId, rootId, userId, text, answering) => addComment(groupId, rootId, userId, text, answering).id,

    // A new comment, and Telegram has the app learn of it at once, joined or not.
    commentRemotely: (groupId, rootId, userId, text) => {
      const message = addComment(groupId, rootId, userId, text);
      const update = { _: 'updateNewChannelMessage', message, pts: client.getNextPts(groupId), ptsCount: 1 };
      client.onServerUpdate.emit(client.createStubUpdates({ updates: [update], peers: [groupId, userId] }));
    },

    // Every thread read mark the app sent, in order: `{ rootId, upTo }`.
    threadReads,

    // A post already in the channel, with the options `message` takes. No update is sent.
    post: (channelId, text, options) => void addMessage(channelId, text, options),

    // The chat is archived on Telegram: out of the main list, in folder 1, as the apps' archive is.
    archive: (userId) => void archived.add(userId),

    // The chat is muted forever.
    mute: (userId) => void muted.add(userId),

    // The chat is pinned to the top of the main list.
    pin: (chatId) => void pinned.add(chatId),

    // A folder the user made that takes in just these chats. Its ids start at 2, as on Telegram.
    folder: (title, chatIds) =>
      void folders.push({
        _: 'dialogFilter',
        id: folders.length + 2,
        title: { _: 'textWithEntities', text: title, entities: [] },
        pinnedPeers: [],
        includePeers: chatIds.map(inputPeerOf),
        excludePeers: [],
      }),

    // The chat's deleted messages, in the order they went, and whether for the other side too.
    deleted: (userId) =>
      (deletions.get(userId) ?? []).map(({ message, forEveryone }) => ({ text: message.message, forEveryone })),

    // The chat as Telegram has it, oldest first: each message's text, whether the account sent it,
    // the text of the message it replies to, and whose message it is a forward of.
    history: (userId) => {
      const history = historyOf(userId);
      const nameOf = (peer) =>
        peer._ === 'peerChannel'
          ? channels.get(getMarkedPeerId(peer.channelId, 'channel')).title
          : users.get(peer.userId).firstName;
      const textOf = (id) => history.find((message) => message.id === id)?.message ?? null;
      return history.map(({ message, out, replyTo, fwdFrom }) => ({
        text: message,
        out,
        replyTo: replyTo === undefined ? null : textOf(replyTo.replyToMsgId),
        forwardedFrom: fwdFrom === undefined ? null : nameOf(fwdFrom.fromId),
      }));
    },

    // The medium of each message in the chat, oldest first, as the app sent it: a photo's bytes, or
    // a document's name, type and bytes. Null for a message with none.
    mediaOf: (chatId) =>
      historyOf(chatId).map(({ media }) => {
        if (media?._ === 'messageMediaPhoto') return { photo: files.get(`${media.photo.id.toNumber()}:y`) };
        if (media?._ !== 'messageMediaDocument') return null;
        const { id, mimeType, attributes } = media.document;
        const name = attributes.find(({ _ }) => _ === 'documentAttributeFilename')?.fileName ?? null;
        return { name, mimeType, bytes: files.get(id.toNumber()) };
      }),

    // Marks the chat read up to its newest message, as if read on another device.
    read: (userId) => markRead(userId),

    // The other side has read all of the account's messages in the chat.
    seen: (chatId) => void seenUpTo.set(chatId, lastOf(chatId)?.id ?? 0),

    // The chat's unread count as Telegram has it: what the app has marked read, it has told Telegram.
    unreadCount: (userId) => unreadIn(userId),

    // A channel's post comes on the channel's own update sequence. `from` is the sender in a group.
    receive: (chatId, text, { from = null } = {}) => {
      const message = addMessage(chatId, text, { from });
      const update = channels.has(chatId)
        ? { _: 'updateNewChannelMessage', message, pts: client.getNextPts(chatId), ptsCount: 1 }
        : { _: 'updateNewMessage', message, pts: client.getNextPts(), ptsCount: 1 };
      const peers = from === null ? [chatId] : [chatId, from];
      client.onServerUpdate.emit(client.createStubUpdates({ updates: [update], peers }));
    },

    // The other side starts typing: in a group, `from`.
    typing: (chatId, { from = chatId } = {}) => {
      const action = { _: 'sendMessageTypingAction' };
      const update = channels.has(chatId)
        ? { _: 'updateChannelUserTyping', channelId: channels.get(chatId).id, fromId: peerUser(from), action }
        : { _: 'updateUserTyping', userId: from, action };
      const peers = from === chatId ? [chatId] : [chatId, from];
      client.onServerUpdate.emit(client.createStubUpdates({ updates: [update], peers }));
    },

    // The channel's post with this text is deleted elsewhere, for everyone.
    deletePostRemotely: (channelId, text) => {
      const { id } = historyOf(channelId).find((message) => message.message === text);
      chats.set(
        channelId,
        historyOf(channelId).filter((message) => message.id !== id),
      );
      const update = {
        _: 'updateDeleteChannelMessages',
        channelId: channels.get(channelId).id,
        messages: [id],
        pts: client.getNextPts(channelId),
        ptsCount: 1,
      };
      client.onServerUpdate.emit(client.createStubUpdates({ updates: [update], peers: [channelId] }));
    },

    // The channel's post with this text has `count` comments now, and Telegram says so with an edit.
    countCommentsRemotely: (channelId, text, count) => {
      const edited = historyOf(channelId).find((message) => message.message === text);
      edited.replies = { _: 'messageReplies', comments: true, replies: count, repliesPts: 0 };
      const update = {
        _: 'updateEditChannelMessage',
        message: edited,
        pts: client.getNextPts(channelId),
        ptsCount: 1,
      };
      client.onServerUpdate.emit(client.createStubUpdates({ updates: [update], peers: [channelId] }));
    },

    // Calls to `method` are answered as they come, but the answers reach the app only once the
    // returned function is called: whatever changes meanwhile isn't in them.
    holdAnswers: (method) => {
      const { promise, resolve } = Promise.withResolvers();
      answersHeld.set(method, promise);
      return () => {
        answersHeld.delete(method);
        resolve();
      };
    },

    // Sent messages get no answer, and so stay pending in the app, until the returned function is called.
    holdSends: () => {
      const { promise, resolve } = Promise.withResolvers();
      sendsHeld = promise;
      return () => {
        sendsHeld = null;
        resolve();
      };
    },

    // `from` had reacted to the message with this text with `emoji` (one, or a list: all of theirs)
    // before the app started; in a private chat `from` is the other side unless said. No update is sent.
    react: (chatId, text, emoji, { from = chatId } = {}) =>
      void setReactions(chatId, withText(chatId, text), from, [emoji].flat()),

    // The channel or group lets its members react with these emoji only; none, with an empty list.
    allowReactions: (chatId, emojis) =>
      void allowedReactions.set(
        chatId,
        emojis.length === 0
          ? { _: 'chatReactionsNone' }
          : { _: 'chatReactionsSome', reactions: emojis.map((emoticon) => ({ _: 'reactionEmoji', emoticon })) },
      ),

    // The same, now, and Telegram tells the app, as `reactionsUpdate` says.
    reactRemotely: (chatId, text, emoji, { from = chatId } = {}) => {
      const message = setReactions(chatId, withText(chatId, text), from, [emoji].flat());
      const update = reactionsUpdate(chatId, message, { min: from !== SELF_ID });
      client.onServerUpdate.emit(client.createStubUpdates({ updates: [update], peers: [chatId, SELF_ID] }));
    },

    // The message with this text is edited to `newText` elsewhere: its sender changed it on their device.
    editRemotely: (userId, text, newText) => {
      const edited = historyOf(userId).find((message) => message.message === text);
      edited.message = newText;
      edited.editDate = client.getNextDate();
      const update = { _: 'updateEditMessage', message: edited, pts: client.getNextPts(), ptsCount: 1 };
      client.onServerUpdate.emit(client.createStubUpdates({ updates: [update], peers: [userId] }));
    },
  };
};

module.exports = { createTelegram };
