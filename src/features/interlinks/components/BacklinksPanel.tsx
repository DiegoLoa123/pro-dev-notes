import { useLiveQuery } from 'dexie-react-hooks';
import { CornerDownRight } from 'lucide-react';

import type { Note } from '../../notes/domain/Note';
import { interlinkService } from '../services/interlink.service';

interface BacklinksPanelProps {
  noteId: string;
  notes: Note[];
  onOpenNote: (noteId: string) => void;
}

/** Lista las notas que enlazan a la nota actual. */
export function BacklinksPanel({ noteId, notes, onOpenNote }: Readonly<BacklinksPanelProps>) {
  const incoming = useLiveQuery(() => interlinkService.getIncomingLinks(noteId), [noteId], []);

  const sourceIds = new Set(incoming.map((link) => link.sourceNoteId));
  const sources = notes.filter((note) => sourceIds.has(note.id));
  if (sources.length === 0) return null;

  return (
    <section aria-label="Notas que enlazan aquí" className="border-t border-(--border-default) pt-4">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-(--text-muted)">
        Mencionada en ({sources.length})
      </h2>

      <ul className="flex flex-wrap gap-2">
        {sources.map((note) => (
          <li key={note.id} className="max-w-full">
            <button
              type="button"
              onClick={() => onOpenNote(note.id)}
              className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-(--note-link-bg) px-2.5 py-1 text-sm text-(--note-link-text) hover:bg-(--note-link-hover-bg) focus-visible:outline-2 focus-visible:outline-(--color-focus)"
            >
              <CornerDownRight size={14} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{note.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
