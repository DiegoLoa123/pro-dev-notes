import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import { CaseSensitive, ChevronDown, ChevronUp, Replace, ReplaceAll, X } from 'lucide-react';

import { getSearchReplaceState } from '../extensions/SearchReplace';
import { ToolbarButton } from './ToolbarPrimitives';

interface SearchReplaceBarProps {
  editor: Editor;
  canReplace: boolean;
  onClose: () => void;
}

const INPUT_CLASS =
  'min-w-0 flex-1 rounded-md border border-(--input-border) bg-(--input-bg) px-2 py-1.5 text-sm text-(--input-text) ' +
  'focus:border-(--color-focus)';

export function SearchReplaceBar({ editor, canReplace, onClose }: Readonly<SearchReplaceBarProps>) {
  const [term, setTerm] = useState('');
  const [replacement, setReplacement] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { count, current, caseSensitive } = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      const search = getSearchReplaceState(instance);
      return {
        count: search.matches.length,
        current: search.current,
        caseSensitive: search.caseSensitive,
      };
    },
  });

  useEffect(() => {
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  }, []);

  const changeTerm = (value: string) => {
    setTerm(value);
    editor.commands.setSearchTerm(value);
  };

  const changeReplacement = (value: string) => {
    setReplacement(value);
    editor.commands.setReplacement(value);
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.shiftKey) editor.commands.goToPreviousMatch();
      else editor.commands.goToNextMatch();
    } else if (event.key === 'Escape') {
      onClose();
    }
  };

  const hasMatches = count > 0;

  return (
    <div role="search" className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <input
          ref={searchInputRef}
          type="search"
          value={term}
          onChange={(event) => changeTerm(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder="Buscar…"
          aria-label="Buscar en la nota"
          className={INPUT_CLASS}
        />

        <span className="min-w-12 shrink-0 text-center text-xs tabular-nums text-(--text-muted)" aria-live="polite">
          {term ? (hasMatches ? `${current + 1}/${count}` : '0/0') : ''}
        </span>

        <ToolbarButton icon={CaseSensitive} label="Distinguir mayúsculas" active={caseSensitive} onClick={() => editor.commands.setSearchCaseSensitive(!caseSensitive)} />
        <ToolbarButton icon={ChevronUp} label="Coincidencia anterior" disabled={!hasMatches} onClick={() => editor.commands.goToPreviousMatch()} />
        <ToolbarButton icon={ChevronDown} label="Coincidencia siguiente" disabled={!hasMatches} onClick={() => editor.commands.goToNextMatch()} />
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-1">
        {canReplace && (
          <>
            <input
              type="text"
              value={replacement}
              onChange={(event) => changeReplacement(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
              placeholder="Reemplazar con…"
              aria-label="Texto de reemplazo"
              className={INPUT_CLASS}
            />
            <ToolbarButton icon={Replace} label="Reemplazar" disabled={!hasMatches} onClick={() => editor.commands.replaceCurrentMatch()} />
            <ToolbarButton icon={ReplaceAll} label="Reemplazar todo" disabled={!hasMatches} onClick={() => editor.commands.replaceAllMatches()} />
          </>
        )}
        <span className="flex-1 sm:hidden" />
        <ToolbarButton icon={X} label="Cerrar búsqueda" shortcut="Esc" onClick={onClose} />
      </div>
    </div>
  );
}
