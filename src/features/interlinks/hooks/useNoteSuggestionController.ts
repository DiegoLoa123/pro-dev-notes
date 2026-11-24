import { useCallback, useMemo, useRef, useState } from 'react';

import type {
  NoteSuggestionController,
  NoteSuggestionUi,
} from '../extensions/NoteLinkExtension';

/**
 * Mantiene el estado del dropdown de enlaces. El controller es estable
 * (el editor solo se crea una vez) y siempre lee el estado vigente por ref.
 */
export function useNoteSuggestionController() {
  const [ui, setUi] = useState<NoteSuggestionUi | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const uiRef = useRef<NoteSuggestionUi | null>(null);
  const indexRef = useRef(0);

  const updateIndex = useCallback((value: number) => {
    indexRef.current = value;
    setActiveIndex(value);
  }, []);

  const controller = useMemo<NoteSuggestionController>(() => ({
    show: (next) => {
      if (uiRef.current?.query !== next.query) updateIndex(0);
      uiRef.current = next;
      setUi(next);
    },

    hide: () => {
      uiRef.current = null;
      updateIndex(0);
      setUi(null);
    },

    handleKeyDown: (event) => {
      const current = uiRef.current;
      const count = current?.items.length ?? 0;
      if (!current || count === 0) return false;

      switch (event.key) {
        case 'ArrowDown':
          updateIndex((indexRef.current + 1) % count);
          return true;
        case 'ArrowUp':
          updateIndex((indexRef.current - 1 + count) % count);
          return true;
        case 'Enter':
        case 'Tab': {
          const note = current.items[Math.min(indexRef.current, count - 1)];
          if (note) current.select(note);
          return true;
        }
        default:
          return false;
      }
    },
  }), [updateIndex]);

  return { ui, activeIndex, setActiveIndex: updateIndex, controller };
}
