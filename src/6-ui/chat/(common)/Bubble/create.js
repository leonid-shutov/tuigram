// Every bubble gets the same nodes up front, hidden until `paint` gives them something to draw (a
// hidden child takes no rows), so flipping an album or editing a caption only ever repaints —
// nothing is rebuilt. The picture exists only when some medium is drawable, sized once by the
// album size.
//
// A bubble never grows past MAX_WIDTH cells, so a long message wraps at a readable width however
// wide the terminal is; a narrower chat section still squeezes it below that.
const MAX_WIDTH = 100;

// Who a message is from, when where it's drawn doesn't say already: in a stream of many chats, its
// chat; in a group, its sender; in a private chat or a channel, the pane's title says it, as it does
// for the post comments start from.
/** @param {ChatMessage} message @param {import('../../../../../types/domain').Place} place */
const nameIn = (message, place) => {
  if (place.kind === 'stream') return message.chatName ?? null;
  if (Place.startsFrom(place, message.id)) return null;
  if (message.isGroup && !message.sender.isSelf) return message.sender.displayName;
  return null;
};

/** @type {typeof Bubble.create} */
(message, place) => {
  const { sender, forwardedFrom } = message;
  const protocol = config.imageProtocol;
  const size = Bubble.albumSize(message.media);
  const muted = { fg: config.theme.muted, flexShrink: 0, visible: false };
  const counter = Text(muted);
  const picture = protocol === 'off' || size === null ? null : Picture(protocol, size);
  const label = Text({ ...muted, attributes: tui.TextAttributes.ITALIC });
  // Always two rows, unresolved or not, so a reply resolving later never changes the bubble's
  // height; `wrapMode: 'none'` keeps each line its own row even in a bubble narrower than it.
  const reply = Text({ flexShrink: 0, wrapMode: 'none', visible: false });
  // `flexShrink: 1` (opentui's default, spelled out because it matters) so the text is the second
  // child to yield to the bubble's height cap, after the picture (see Picture.js) has given up
  // rows down to its own floor: yoga then hands the text whatever rows are left, and it becomes
  // the bubble's scroll window — see scrollMessage.
  const text = Text({ fg: config.theme.fg, flexShrink: 1, visible: false });
  // One row at most (`Reactions.paint` folds the overflow into `+N`), and never squeezed: when the
  // bubble hits its height cap the text scrolls, the reactions stay put under it.
  const reactions = Text({ flexShrink: 0, wrapMode: 'none', visible: false });

  const fullName = nameIn(message, place);
  const name = fullName === null ? null : fullName.slice(0, 24);

  // The post comments start from is the discussion group's copy of it, forwarded from the channel
  // the pane's title names already.
  const forwardText =
    forwardedFrom &&
    !Place.startsFrom(place, message.id) &&
    Text({
      content: new tui.StyledText([
        tui.fg(config.theme.muted)(tui.italic('↪ Forwarded from ')),
        tui.fg(Sender.color(String(forwardedFrom.id ?? forwardedFrom.displayName)))(
          tui.italic(forwardedFrom.displayName.slice(0, 24)),
        ),
      ]),
      flexShrink: 0,
    });

  const box = Box({
    flexDirection: 'column',
    borderStyle: config.theme.borderStyle,
    customBorderChars: config.theme.borderChars,
    borderColor: sender.isSelf ? config.theme.selfBorder : config.theme.border,
    paddingX: 1,
    alignSelf: sender.isSelf ? 'flex-end' : 'flex-start',
    maxWidth: MAX_WIDTH,
    focusedBorderColor: config.theme.selected,
    focusable: true,

    // The bubble yields to its slot's height cap (below): `flexShrink: 1` here, but `0` on the
    // forward line, the reply AND the labels keeps them at their own rows instead of being squeezed
    // onto shared lines (a label landing on the text's first line). The picture and the text are
    // the two children that DO shrink, in that order — see Picture.js and `text` above — so a tall
    // photo gives up rows before the caption loses even one line, and the text only becomes the
    // bubble's scroll window once the picture has hit its own floor. `overflow` then clips
    // whatever the text hasn't scrolled to, inside the bubble's own border.
    flexShrink: 1,
    overflow: 'hidden',

    children: [forwardText, reply, counter, picture, label, text, reactions],

    // eslint-disable-next-line no-extra-parens -- prettier insists on these parens
    ...(name && {
      title: ` ${name} `,
      titleAlignment: 'left',
      titleColor: Sender.color(String(sender.id)),
    }),
  });

  // What the scroll holds: the bubble, under its day separator when it is the day's first and the
  // unread divider when it is the first new message. A message longer than the chat section is
  // unreadable and impossible to select sensibly, so the slot never outgrows the section: '100%' is
  // the scroll viewport's inner height, which yoga re-resolves on every layout pass — it tracks a
  // terminal resize and the message prompt growing under it with nothing to recompute — and what
  // sits over the bubble takes its rows out of the bubble's share, so they always fit together.
  const slot = Box({ flexDirection: 'column', gap: 1, maxHeight: '100%', flexShrink: 0, children: [box] });

  const titleWidth = name === null ? 0 : name.length + 6;
  /** @type {BubbleView} */
  const view = {
    slot,
    box,
    reply,
    counter,
    picture,
    label,
    text,
    reactions,
    titleWidth,
    commentsLabel: null,
    place,
    message,
    mediumIndex: 0,
    player: null,
    video: null,
  };
  box.renderAfter = (buffer) => {
    Bubble.drawComments(view, buffer);
    Bubble.drawScrollbar(view, buffer);
  };
  // The wheel scrolls the text through `chat.scrollDown`, the selected message's only.
  Mouse.ignoreWheel(text);
  Bubble.paint(view);
  return view;
};
