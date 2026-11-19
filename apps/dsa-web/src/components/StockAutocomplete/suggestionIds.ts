/** DOM id of one stock suggestion, shared by the listbox option and the combobox's `aria-activedescendant`. */
export const suggestionOptionId = (listId: string, index: number) => `${listId}-option-${index}`;
