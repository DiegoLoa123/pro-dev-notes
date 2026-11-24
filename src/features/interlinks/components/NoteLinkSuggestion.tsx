import { useEffect, useReducer } from 'react';
import { FileText } from 'lucide-react';

import type { NoteSuggestionUi } from '../extensions/NoteLinkExtension';

interface NoteLinkSuggestionListProps {
  ui: NoteSuggestionUi | null;
  activeIndex: number;
  onHover: (index: number) => void;
}

const MAX_WIDTH = 320;
const MAX_HEIGHT = 264;
const ROW_HEIGHT = 52;
const GAP = 6;
const MARGIN = 8;

const toSnippet = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll('&nbsp;', ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, 70);

export function NoteLinkSuggestionList({ ui, activeIndex, onHover }: Readonly<NoteLinkSuggestionListProps>) {
  const [, reposition] = useReducer((tick: number) => tick + 1, 0);
  const isOpen = Boolean(ui && ui.items.length > 0);

  // El dropdown es `fixed`: hay que recalcular al hacer scroll o redimensionar.
  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
    };
  }, [isOpen]);

  const rect = ui?.clientRect?.();
  if (!ui || !isOpen || !rect) return null;

  const width = Math.min(MAX_WIDTH, window.innerWidth - MARGIN * 2);
  const height = Math.min(MAX_HEIGHT, ui.items.length * ROW_HEIGHT + 32);
  const fitsBelow = rect.bottom + GAP + height <= window.innerHeight - MARGIN;
  const top = fitsBelow ? rect.bottom + GAP : Math.max(MARGIN, rect.top - GAP - height);
  const left = Math.min(Math.max(MARGIN, rect.left), window.innerWidth - width - MARGIN);

  return (
    <div
      role="listbox"
      aria-label="Notas disponibles para enlazar"
      style={{ top, left, width, maxHeight: MAX_HEIGHT }}
      className="fixed z-50 flex flex-col overflow-hidden rounded-lg border border-(--border-default) bg-(--surface-bg) text-(--text-primary) shadow-xl"
    >
      <p className="shrink-0 border-b border-(--border-default) px-3 py-1.5 text-[11px] font-medium uppercase tracking-wide text-(--text-muted)">
        Enlazar nota
      </p>

      <ul className="min-h-0 overflow-y-auto p-1">
        {ui.items.map((note, index) => {
          const active = index === activeIndex;
          const snippet = toSnippet(note.content);
          return (
            <li key={note.id} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={active}
                ref={(element) => { if (active) element?.scrollIntoView({ block: 'nearest' }); }}
                // mousedown evita que el editor pierda el foco antes de insertar.
                onMouseDown={(event) => { event.preventDefault(); ui.select(note); }}
                onMouseEnter={() => onHover(index)}
                className={[
                  'flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left',
                  active ? 'bg-(--item-selected-bg) text-(--item-selected-text)' : 'hover:bg-(--surface-hover)',
                ].join(' ')}
              >
                <FileText size={16} aria-hidden="true" className="mt-0.5 shrink-0 opacity-70" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{note.title}</span>
                  {snippet && (
                    <span className="block truncate text-xs text-(--text-muted)">{snippet}</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
