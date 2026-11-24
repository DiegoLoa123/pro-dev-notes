import { useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/react';

const WORDS_PER_MINUTE = 220;

const formatNumber = (value: number) => value.toLocaleString('es');

export function EditorStatusBar({ editor }: Readonly<{ editor: Editor }>) {
  const { words, characters } = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      words: instance.storage.characterCount.words() as number,
      characters: instance.storage.characterCount.characters() as number,
    }),
  });

  const minutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-(--text-muted) tabular-nums" aria-label="Estadísticas del texto">
      <span>{formatNumber(words)} {words === 1 ? 'palabra' : 'palabras'}</span>
      <span>{formatNumber(characters)} {characters === 1 ? 'carácter' : 'caracteres'}</span>
      {words > 0 && <span>≈ {minutes} min de lectura</span>}
    </div>
  );
}
