import { Extension } from '@tiptap/core';
import type { Editor } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion from '@tiptap/suggestion';
import type { SuggestionProps } from '@tiptap/suggestion';

import type { Note } from '../../notes/domain/Note';

export interface NoteSuggestionUi {
  items: Note[];
  query: string;
  clientRect: (() => DOMRect | null) | null;
  select: (note: Note) => void;
}

/** Puente entre el plugin de ProseMirror y el dropdown de React. */
export interface NoteSuggestionController {
  show: (ui: NoteSuggestionUi) => void;
  hide: () => void;
  handleKeyDown: (event: KeyboardEvent) => boolean;
}

interface NoteLinkSuggestionOptions {
  /** Devuelve las notas enlazables vigentes (sin la nota actual ni las eliminadas). */
  getNotes: () => Note[];
  controller: NoteSuggestionController;
}

const MAX_RESULTS = 8;
const MAX_QUERY_LENGTH = 80;

const normalize = (value: string) =>
  value.normalize('NFD').replaceAll(/\p{Diacritic}/gu, '').toLocaleLowerCase();

export const searchNotes = (notes: Note[], query: string): Note[] => {
  const needle = normalize(query.trim());
  if (!needle) return notes.slice(0, MAX_RESULTS);

  const starts: Note[] = [];
  const contains: Note[] = [];
  for (const note of notes) {
    const title = normalize(note.title);
    if (title.startsWith(needle)) starts.push(note);
    else if (title.includes(needle)) contains.push(note);
  }
  return [...starts, ...contains].slice(0, MAX_RESULTS);
};

const insertNoteLink = (editor: Editor, range: { from: number; to: number }, note: Note) => {
  editor
    .chain()
    .focus()
    .insertContentAt(range, [
      {
        type: 'text',
        text: `@${note.title}`,
        marks: [{ type: 'noteLink', attrs: { noteId: note.id } }],
      },
      { type: 'text', text: ' ' },
    ])
    .run();
};

const TRIGGERS = [
  { id: 'at', char: '@', allowedPrefixes: [' '] },
  { id: 'wiki', char: '[[', allowedPrefixes: null },
];

/** Autocompletado de enlaces internos con `@` o `[[`. */
export const NoteLinkSuggestion = Extension.create<NoteLinkSuggestionOptions>({
  name: 'noteLinkSuggestion',

  addOptions() {
    return {
      getNotes: () => [],
      controller: { show: () => {}, hide: () => {}, handleKeyDown: () => false },
    };
  },

  addProseMirrorPlugins() {
    const { getNotes, controller } = this.options;

    return TRIGGERS.map(({ id, char, allowedPrefixes }) =>
      Suggestion<Note, Note>({
        editor: this.editor,
        pluginKey: new PluginKey(`noteLinkSuggestion-${id}`),
        char,
        allowSpaces: true,
        allowedPrefixes,
        decorationClass: 'note-suggestion',

        allow: ({ state, range }) => {
          if (range.to - range.from > MAX_QUERY_LENGTH) return false;
          return !state.doc.resolve(range.from).parent.type.spec.code;
        },

        items: ({ query }) => searchNotes(getNotes(), query),

        command: ({ editor, range, props }) => insertNoteLink(editor, range, props),

        render: () => {
          const show = (props: SuggestionProps<Note, Note>) =>
            controller.show({
              items: props.items,
              query: props.query,
              clientRect: props.clientRect ?? null,
              select: (note) => props.command(note),
            });

          return {
            onStart: show,
            onUpdate: show,
            onExit: () => controller.hide(),
            onKeyDown: ({ event }) => controller.handleKeyDown(event),
          };
        },
      }),
    );
  },
});
