import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { RotateCcw, Trash2, TriangleAlert } from 'lucide-react';

import type { NoteContentProps } from '../types/NoteContentProps';

import { NoteEditor } from '../../editor/components/NoteEditor';
import { BacklinksPanel } from '../../interlinks/components/BacklinksPanel';
import { interlinkService } from '../../interlinks/services/interlink.service';
import { NoteHeader } from './NoteHeader';

export default function NoteContent({
  viewMode,
  notes, deletedNotes, folders, tags,
  selectedNoteId,

  notesTitle, notesContent,
  isDirty, isSaving, isReadMode, isBusy,

  saveError,
  waitingForContent,

  backHistory,
  forwardHistory,
  editorEpoch,

  onTitleChange, onContentChange, onToggleReadMode, onBack, onForward,
  onMoveToTrash, onRestore, onDeletePermanently, onMoveNote, onOpenLinkedNote,
}: Readonly<NoteContentProps>) {
  const selectedNote = notes.find(note => note.id === selectedNoteId) ?? null;
  const selectedDeletedNote = deletedNotes.find(note => note.id === selectedNoteId) ?? null;

  // Una nota no se enlaza a sí misma.
  const linkableNotes = useMemo(
    () => notes.filter(note => note.id !== selectedNoteId),
    [notes, selectedNoteId],
  );

  // Dexie vuelve a ejecutar la consulta cuando cambian las tablas de enlaces o notas.
  const brokenLinks = useLiveQuery(
    () => viewMode === 'notes' && selectedNoteId
      ? interlinkService.getBrokenLinks(selectedNoteId)
      : Promise.resolve([]),
    [viewMode, selectedNoteId], [],
  );

  return (
    <section
      aria-label="Contenido de la nota"
      className="min-h-0 min-w-0 overflow-x-hidden overflow-y-auto bg-(--surface-bg) text-(--text-primary)"
    >
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col gap-4 px-3 py-4 sm:px-6 lg:px-10 lg:py-6">
        {viewMode === 'notes' && (
          <>
            <NoteHeader
              selectedNote={selectedNote}
              folders={folders}
              tags={tags}
              title={notesTitle}
              isReadMode={isReadMode}
              isBusy={isBusy}
              isDirty={isDirty}
              isSaving={isSaving}
              saveError={saveError}
              waitingForContent={waitingForContent}
              canGoBack={backHistory.length > 0}
              canGoForward={forwardHistory.length > 0}
              onTitleChange={onTitleChange}
              onToggleReadMode={onToggleReadMode}
              onBack={onBack}
              onForward={onForward}
              onMoveToTrash={onMoveToTrash}
              onMoveNote={onMoveNote}
            />

            {saveError && (
              <p role="alert" className="rounded-md border border-(--danger-border) bg-(--danger-bg) p-3 text-sm text-(--danger-text)">
                No se pudo guardar: {saveError}
              </p>
            )}

            {selectedNote && brokenLinks.length > 0 && (
              <p className="flex items-start gap-2 rounded-md border border-(--warning-border) bg-(--warning-bg) p-3 text-sm text-(--warning-text)">
                <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span>
                  Esta nota contiene {brokenLinks.length} enlace{brokenLinks.length === 1 ? '' : 's'}{' '}
                  roto{brokenLinks.length === 1 ? '' : 's'}.
                </span>
              </p>
            )}

            <div className="min-w-0 flex-1">
              <NoteEditor
                key={`edit-${editorEpoch}`}
                content={notesContent}
                onChange={onContentChange}
                editable={!isReadMode && !isBusy}
                notes={linkableNotes}
                onOpenNote={onOpenLinkedNote}
              />
            </div>

            {selectedNote && (
              <BacklinksPanel noteId={selectedNote.id} notes={linkableNotes} onOpenNote={onOpenLinkedNote} />
            )}
          </>
        )}

        {viewMode === 'trash' && !selectedDeletedNote && (
          <p className="py-10 text-center text-sm text-(--text-muted)">
            Selecciona una nota de la papelera para verla.
          </p>
        )}

        {viewMode === 'trash' && selectedDeletedNote && (
          <>
            <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <h1 className="min-w-0 text-[clamp(1.5rem,1.15rem+1.6vw,2.25rem)] leading-tight font-bold break-words">
                {selectedDeletedNote.title}
              </h1>

              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => { void onRestore(selectedDeletedNote.id); }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-(--btn-1-bg) px-3 text-sm font-medium text-(--btn-1-text) hover:bg-(--btn-1-hover)"
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Restaurar
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => { void onDeletePermanently(selectedDeletedNote.id); }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-(--danger-border) px-3 text-sm text-(--danger-text) hover:bg-(--danger-bg)"
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Eliminar definitivamente
                </button>
              </div>
            </header>

            <div className="min-w-0 flex-1">
              <NoteEditor
                key={`trash-${editorEpoch}`}
                content={selectedDeletedNote.content}
                editable={false}
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
