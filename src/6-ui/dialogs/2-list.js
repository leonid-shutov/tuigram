const dialogsList = Select({
  id: 'dialogsList',
  height: '100%',
  options: [],
  backgroundColor: config.theme.bg,
  focusedBackgroundColor: config.theme.bg,
  textColor: config.theme.fg,
  focusedTextColor: config.theme.fg,
  descriptionColor: config.theme.muted,
  selectedBackgroundColor: config.theme.selection,
  selectedTextColor: config.theme.fg,
  selectedDescriptionColor: config.theme.muted,
  showSelectionIndicator: false,
});

// The unread count in `unread`, or `muted` for a muted chat. See Select.paintMarker.
const UNREAD_COLOR = tui.parseColor(config.theme.unread);
const MUTED_UNREAD_COLOR = tui.parseColor(config.theme.muted);
Select.paintMarker(
  dialogsList,
  (/** @type {DialogOption} */ option) => (option.isMuted ? MUTED_UNREAD_COLOR : UNREAD_COLOR),
  'start',
);

Select.onRowClick(dialogsList, () => self.open());

dialogsList;
