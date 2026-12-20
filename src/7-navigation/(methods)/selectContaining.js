/** @type {SectionName[]} */
const SECTIONS = ['dialogs', 'chat', 'messagePrompt', 'picker', 'choice', 'filePicker', 'viewer'];

/** @type {Navigation['selectContaining']} */
(renderable) => {
  for (let node = renderable; node !== null; node = node.parent) {
    const section = SECTIONS.find((name) => ui[name].component === node);
    if (section !== undefined) return void navigation.select(section);
  }
};
