import { Mark, mergeAttributes } from '@tiptap/core';

export const NoteLinkMark = Mark.create({
  name: 'noteLink',
  inclusive: false,

  addAttributes() {
    return {
      noteId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-note-id'),
        renderHTML: (attributes) => ({'data-note-id': attributes.noteId}),
      },
    };
  },

  parseHTML() {
    return [{tag: 'span[data-note-link="true"]'}];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(
        HTMLAttributes,
        {
          'data-note-link': 'true',
          class: 'note-link',
        },
      ),
      0,
    ];
  },
});