/** @type {ChatSection['selectMessage']} */
(key) => {
  const index = self.views.indexOf(key);
  if (index === -1) self.selectLast();
  else self.selectAt(index);
};
