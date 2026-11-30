const search = SearchList({ id: 'pickerSearch', flexGrow: 1, theme: config.theme });

Select.onRowClick(search.list, () => self.pick());

search;
