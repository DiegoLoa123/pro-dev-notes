import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Typography from '@tiptap/extension-typography';
import { CharacterCount, Placeholder } from '@tiptap/extensions';

import type { Note } from '../../notes/domain/Note';
import { useLatest } from '../../../shared/hooks/useLatest';
import { NoteLinkMark } from '../../interlinks/extensions/NoteLinkMark';
import { NoteLinkSuggestion } from '../../interlinks/extensions/NoteLinkExtension';
import { NoteLinkSuggestionList } from '../../interlinks/components/NoteLinkSuggestion';
import { useNoteSuggestionController } from '../../interlinks/hooks/useNoteSuggestionController';
import { SearchReplace } from '../extensions/SearchReplace';

import { EditorToolbar } from './EditorToolbar';
import { SearchReplaceBar } from './SearchReplaceBar';
import { EditorStatusBar } from './EditorStatusBar';

interface NoteEditorProps {
  content: string;
  onChange?: (html: string) => void;

  editable?: boolean;
  /** Notas que se pueden enlazar (sin la nota actual ni las eliminadas). */
  notes?: Note[];
  onOpenNote?: (noteId: string) => void;
}

const WIKILINK_PATTERN = /\[\[([^[\]]+)\]\]$/;

export function NoteEditor({
  content,
  onChange,
  editable = true,
  notes = [],
  onOpenNote,
}: Readonly<NoteEditorProps>) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { ui, activeIndex, setActiveIndex, controller } = useNoteSuggestionController();

  // El editor se crea una sola vez: sus callbacks leen siempre la última versión.
  const getNotes = useLatest(notes);
  const getOnChange = useLatest(onChange);
  const getOnOpenNote = useLatest(onOpenNote);
  const lastHtmlRef = useRef<string | null>(null);

  const editor = useEditor({
    editable,
    content,

    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Typography.configure({
        // Símbolos poco útiles en narrativa; evitamos reemplazos inesperados.
        copyright: false,
        trademark: false,
        servicemark: false,
        registeredTrademark: false,
        oneHalf: false,
        oneQuarter: false,
        threeQuarters: false,
        plusMinus: false,
        notEqual: false,
        multiplication: false,
        superscriptTwo: false,
        superscriptThree: false,
      }),
      Placeholder.configure({
        placeholder: 'Empieza a escribir… usa @ o [[ para enlazar otra nota',
      }),
      CharacterCount,
      SearchReplace,
      NoteLinkMark,
      NoteLinkSuggestion.configure({
        getNotes: () => getNotes().filter((note) => note.isDeleted === 0),
        controller,
      }),
    ],

    // Referencia de HTML normalizado: solo cambios reales del usuario cuentan como "sucio".
    onCreate: ({ editor: instance }) => {
      lastHtmlRef.current = instance.getHTML();
    },

    onUpdate: ({ editor: instance, transaction }) => {
      if (!instance.isEditable || !transaction.docChanged) return;

      const html = instance.getHTML();
      if (html === lastHtmlRef.current) return;

      lastHtmlRef.current = html;
      getOnChange()?.(html);
    },

    editorProps: {
      attributes: {
        'aria-label': 'Contenido de la nota',
        lang: 'es',
      },

      // Compatibilidad: escribir [[Título exacto]] sigue resolviéndose automáticamente.
      handleTextInput(view, from, to, text) {
        if (text !== ']') return false;

        const resolved = view.state.doc.resolve(from);
        const textBefore = resolved.parent.textBetween(0, resolved.parentOffset, '\n', '\n') + text;

        const match = WIKILINK_PATTERN.exec(textBefore);
        if (!match) return false;

        const requestedTitle = match[1].trim().toLocaleLowerCase();
        const candidates = getNotes().filter(
          (note) => note.isDeleted === 0 && note.title.trim().toLocaleLowerCase() === requestedTitle,
        );

        // Con títulos repetidos no se resuelve automáticamente.
        if (candidates.length !== 1) return false;

        const target = candidates[0];
        const mark = view.state.schema.marks.noteLink.create({ noteId: target.id });
        const textNode = view.state.schema.text(`@${target.title}`, [mark]);

        // El último ] todavía no está en el documento.
        const start = from - (match[0].length - text.length);
        view.dispatch(view.state.tr.replaceWith(start, to, textNode));
        return true;
      },

      handleClick(_view, _position, event) {
        const element = event.target as HTMLElement;
        const link = element.closest<HTMLElement>('[data-note-link="true"]');
        const noteId = link?.dataset.noteId;
        if (!noteId) return false;

        event.preventDefault();
        getOnOpenNote()?.(noteId);
        return true;
      },
    },
  });

  // Sincroniza cambios externos sin pisar lo que el usuario está escribiendo.
  useEffect(() => {
    if (!editor || editor.isFocused) return;
    if (editor.getHTML() === content) return;

    editor.commands.setContent(content, { emitUpdate: false });
    lastHtmlRef.current = editor.getHTML();
  }, [content, editor]);

  useEffect(() => {
    // emitUpdate=false: cambiar el modo no es una edición y no debe marcar la nota como sucia.
    editor?.setEditable(editable, false);
  }, [editor, editable]);

  if (!editor) return null;

  const closeSearch = () => {
    editor.commands.clearSearch();
    setSearchOpen(false);
    if (editor.isEditable) editor.commands.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      setSearchOpen(true);
    }
  };

  return (
    <div onKeyDown={handleKeyDown} className="flex min-w-0 flex-col">
      {(editable || searchOpen) && (
        <div className="sticky top-0 z-20 -mx-3 border-b border-(--border-default) bg-(--surface-bg) px-3 py-1.5 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
          {editable && (
            <EditorToolbar
              editor={editor}
              searchOpen={searchOpen}
              onToggleSearch={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
            />
          )}
          {searchOpen && <SearchReplaceBar editor={editor} canReplace={editable} onClose={closeSearch} />}
        </div>
      )}

      <EditorContent
        editor={editor}
        className={[
          'flex min-w-0 min-h-[45dvh] leading-normal p-1 md:p-2 mt-2 mb-3',
          'md:rounded-md border-y lg:border border-(--border-normal)',
          'shadow-[0_0_5px_5px_var(--shadow-1)] lg:shadow-md shadow-(color:--shadow-1)'
        ].join(" ")}
      />

      <div className="sticky bottom-0 z-10 -mx-3 border-t border-(--border-default) bg-(--surface-bg) px-3 py-1.5 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <EditorStatusBar editor={editor} />
      </div>

      <NoteLinkSuggestionList ui={ui} activeIndex={activeIndex} onHover={setActiveIndex} />
    </div>
  );
}
