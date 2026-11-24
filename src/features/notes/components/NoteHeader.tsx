import type { ChangeEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Eye, Folder as FolderIcon, Pencil, Trash2 } from 'lucide-react';

import type { Folder } from '../../folders/domain/Folder';
import type { Note } from '../domain/Note';
import { NoteTags } from '../../tags/components/NoteTags';
import type { Tag } from '../../tags/domain/Tag';
import { SaveStatus } from './SaveStatus';

interface NoteHeaderProps {
  selectedNote: Note | null;
  folders: Folder[];
  tags: Tag[];

  title: string;
  isReadMode: boolean;
  isBusy: boolean;

  isDirty: boolean;
  isSaving: boolean;
  saveError: string | null;
  waitingForContent: boolean;

  canGoBack: boolean;
  canGoForward: boolean;

  onTitleChange: (value: string) => void;
  onToggleReadMode: () => void;
  onBack: () => void;
  onForward: () => void;
  onMoveToTrash: (note: Note) => Promise<void>;
  onMoveNote: (folderId: string | null) => Promise<void>;
}

const SECONDARY_BUTTON =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-(--border-default) px-2.5 text-sm ' +
  'text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary) ' +
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--color-focus)';

function ActionButton({
  label, icon, showLabel = false, disabled, onClick, className = SECONDARY_BUTTON,
}: Readonly<{
  label: string;
  icon: ReactNode;
  /** Muestra el texto solo desde `sm`; en mobile queda el ícono. */
  showLabel?: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}>) {
  return (
    <button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick} className={className}>
      {icon}
      {showLabel && <span className="hidden sm:inline">{label}</span>}
    </button>
  );
}

export function NoteHeader({
  selectedNote, folders, tags,
  title, isReadMode, isBusy,
  isDirty, isSaving, saveError, waitingForContent,
  canGoBack, canGoForward,
  onTitleChange, onToggleReadMode, onBack, onForward, onMoveToTrash, onMoveNote,
}: Readonly<NoteHeaderProps>) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {selectedNote && (
          <>
            <ActionButton label="Atrás" icon={<ArrowLeft size={17} aria-hidden="true" />} disabled={isBusy || !canGoBack} onClick={onBack} />
            <ActionButton label="Adelante" icon={<ArrowRight size={17} aria-hidden="true" />} disabled={isBusy || !canGoForward} onClick={onForward} />
          </>
        )}

        <div className="ml-auto flex min-w-0 items-center gap-2">
          <SaveStatus saveError={saveError} isSaving={isSaving} waitingForContent={waitingForContent} isDirty={isDirty} />

          {selectedNote && (
            <>
              <ActionButton
                label={isReadMode ? 'Editar' : 'Modo lectura'}
                icon={isReadMode ? <Pencil size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                showLabel
                disabled={isBusy}
                onClick={onToggleReadMode}
              />
              <ActionButton
                label="Enviar a papelera"
                icon={<Trash2 size={17} aria-hidden="true" />}
                disabled={isBusy}
                onClick={() => { void onMoveToTrash(selectedNote); }}
                className={`${SECONDARY_BUTTON} border-(--danger-border) text-(--danger-text) hover:bg-(--danger-bg) hover:text-(--danger-text)`}
              />
            </>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="note-title" className="sr-only">Título</label>
        <input
          id="note-title"
          value={title}
          readOnly={isReadMode}
          disabled={isBusy}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onTitleChange(event.target.value)}
          placeholder="Título de la nota"
          className="w-full border-b border-transparent bg-transparent! py-1 text-[clamp(1.5rem,1.15rem+1.6vw,2.25rem)] leading-tight font-bold text-(--text-primary) placeholder:text-(--input-placeholder) focus:border-(--color-focus)"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
        {selectedNote && (
          <label className="inline-flex min-w-0 items-center gap-1.5 text-sm text-(--text-secondary)">
            <FolderIcon size={15} aria-hidden="true" className="shrink-0" />
            <span className="sr-only">Carpeta</span>
            <select
              value={selectedNote.folderId ?? ''}
              disabled={isReadMode || isBusy}
              onChange={(event: ChangeEvent<HTMLSelectElement>) => { void onMoveNote(event.target.value || null); }}
              className="min-w-0 max-w-full flex-1 rounded-md border border-(--input-border) bg-(--input-bg) px-2 py-1 text-(--input-text) focus:border-(--color-focus) sm:max-w-56"
            >
              <option value="">Sin carpeta</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>{folder.name}</option>
              ))}
            </select>
          </label>
        )}

        {selectedNote && <NoteTags noteId={selectedNote.id} tags={tags} />}
      </div>
    </header>
  );
}
