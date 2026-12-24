// Nothing changes here once the reaction is sent: Telegram's update brings it to the store, as it
// brings anyone's. What is toggled is the message as it stands at the pick, not at the key press.
/** @type {Actions['react']} */
async () => {
  const message = ui.chat.selectedMessage;
  if (!Message.isConfirmed(message)) return;
  const { chatId, id } = message;
  const rules = await Result.fromPromise(messenger.getReactionRules(chatId));
  if (!rules.ok) return void ui.errors.report(Locale.t('Could not load the reactions.'), rules.error);
  const { choices, limit } = rules.unwrap();
  if (choices.length === 0) return void ui.chat.flashStatus(Locale.t('reactions are off here'));
  ui.picker.open({
    title: ` ${Locale.t(keymap.commands.message['message.react'].title)} `,
    placeholder: Locale.t('Search reactions…'),
    pickHint: 'React',
    items: choices.map(({ emoji, title }) => ({ name: `${emoji} ${title}`, description: '', value: emoji })),
    /** @param {string} emoji */
    onPick: async (emoji) => {
      navigation.select('chat');
      const current = store.chat.findConfirmed(chatId, id);
      if (current === null) return void ui.chat.flashStatus(Locale.t('message is gone'));
      const keys = Message.toggleReaction(current, emoji, limit);
      const sent = await Result.fromPromise(messenger.react(current, keys));
      if (!sent.ok) ui.errors.report(Locale.t('Could not react to the message.'), sent.error);
    },
  });
  navigation.select('picker');
};
