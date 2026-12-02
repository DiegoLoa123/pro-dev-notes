import { useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Eye, Folder as FolderIcon, X as XIcon, Pencil, Trash2 } from 'lucide-react';

import { Modal, ModalTimer, useModal, type ModalProps, } from '../../../shared/UI/modal';

import type { Folder } from '../../folders/domain/Folder';
import type { Note } from '../domain/Note';
import { NoteTags } from '../../tags/components/NoteTags';
import type { Tag } from '../../tags/domain/Tag';
import { SaveStatus } from './SaveStatus';

import { FolderPicker } from '../../folders/components/FolderPicker';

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
  label,
  icon,
  showLabel = false,
  disabled,
  onClick,
  className = SECONDARY_BUTTON,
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
  title,
  isReadMode, isBusy, isDirty, isSaving, saveError, waitingForContent,
  canGoBack, canGoForward,
  onTitleChange, onToggleReadMode, onBack, onForward, onMoveToTrash, onMoveNote,
}: Readonly<NoteHeaderProps>) {
  const isTitleEmpty = title.trim() === '';
  const folderModal = useModal();

  const [draftFolderId, setDraftFolderId] = useState<string | null>(null);
  const [isMovingFolder, setIsMovingFolder] = useState(false);
  const [folderError, setFolderError] = useState<string | null>(null);
  const currentFolderId = selectedNote?.folderId ?? null;
  const currentFolder = folders.find(f => f.id === currentFolderId);
  console.log(Boolean(currentFolder),"|currentFolder|",currentFolder);

  const openFolderPicker = () => {
    setDraftFolderId(currentFolderId);
    setFolderError(null);
    folderModal.open();
  };

  const confirmFolderSelection = async () => {
    if (
      !selectedNote ||
      isMovingFolder ||
      isBusy ||
      isReadMode
    ) return;

    if (draftFolderId === currentFolderId) {
      folderModal.close();
      return;
    }

    try {
      setIsMovingFolder(true);
      setFolderError(null);
      await onMoveNote(draftFolderId);

      folderModal.close();
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'No se pudo mover la nota.';
      setFolderError(errorMessage);
    } finally {
      setIsMovingFolder(false);
    }
  };

  
  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {selectedNote && (
          <>
            <ActionButton
              label="Atrás"
              icon={<ArrowLeft size={17} aria-hidden="true" />}
              disabled={isBusy || !canGoBack}
              onClick={onBack}
            />
            <ActionButton
              label="Adelante"
              icon={<ArrowRight size={17} aria-hidden="true" />}
              disabled={isBusy || !canGoForward}
              onClick={onForward}
            />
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
        {
          isReadMode ?
          <span className='text-(--color-focus) leading-tight font-bold text-[clamp(1.5rem,1.15rem+1.6vw,2.25rem)]'>
            {title}
          </span>
          :
          <>
            <label htmlFor="note-title" className="sr-only">Título</label>
            <input
              id="note-title"
              value={title}
              readOnly={isReadMode}
              disabled={isBusy}
              onChange={(event: ChangeEvent<HTMLInputElement>) => onTitleChange(event.target.value)}
              placeholder="Título de la nota"
              className={[
                'w-full text-[clamp(1.5rem,1.15rem+1.6vw,2.25rem)] leading-tight',
                'font-bold text-(--text-primary) placeholder:text-(--input-placeholder)',
                'px-1 border-b-2 border-(--border-strong) focus:border-(--color-focus)',
                isTitleEmpty ? 'border-dashed' : 'border-solid'
              ].join(' ')}
            />
          </>
        }
      </div>

      <div className="flex gap-2 sm:flex-wrap sm:items-center px-1.5">
        {/*selectedNote && (
          <label className="inline-flex min-w-0 items-center gap-1.5 text-sm text-(--text-secondary)">
            <FolderIcon size={15} aria-hidden="true"/>
            <span className="sr-only">Carpeta</span>
            <select
              value={selectedNote.folderId ?? ''}
              disabled={isReadMode || isBusy}
              onChange={(event: ChangeEvent<HTMLSelectElement>) => { void onMoveNote(event.target.value || null); }}
              className="min-w-0 rounded-md border border-(--input-border) bg-(--input-bg) px-2 py-1 text-(--input-text) focus:border-(--color-focus) sm:max-w-56"
            >
              <option value="">Sin carpeta</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>{folder.name}</option>
              ))}
            </select>
          </label>
        )*/}

        
        {selectedNote &&
          <>
            <button
              type="button"
              aria-haspopup="menu"
              disabled={isReadMode || isBusy}
              onClick={openFolderPicker}
              className={[
                'cursor-pointer border-2 gap-1',
                'inline-flex items-center py-1 text-xs font-medium',
                'focus-visible:border-(--color-focus) outline-none',

                currentFolder
                  ? 'bg-(--btn-4-hover) pl-0.5 px-1.5 hover:bg-(--btn-4-bg) border-(--btn-4-hover) hover:border-(--btn-4-bg) rounded-md ' +
                    'text-(--btn-1-text) hover:text-(--text-secondary) focus-visible:text-(--text-secondary) focus-visible:bg-(--btn-4-bg)'
                  : 'px-2.5 rounded-full text-(--text-secondary) border-dotted hover:border-solid focus-visible:border-solid border-(--border-strong)',
                  //'rounded-md border px-1 text-sm border-violet-500 hover:bg-(--btn-4-hover) hover:text-white bg-violet-100 text-violet-700'
              ].join(' ')}
            >
              {Boolean(currentFolder) && <XIcon size={15} />}
              <FolderIcon size={15} aria-hidden="true" className={currentFolder ? 'fill-current' : undefined}/>
              {currentFolder?.name ?? 'Sin carpeta'}
            </button>

            <Modal
              open={folderModal.isOpen}
              onClose={folderModal.close}
              title="Seleccionar carpeta"
              description="Elige dónde deseas organizar tu nota."
              icon={<FolderIcon size={22} />}
              modalSize="lg"
              backdropBlur={false}
              busy={isMovingFolder}
              footer={
                <>
                  <button
                    type="button"
                    disabled={isMovingFolder}
                    onClick={folderModal.close}
                    className="
                      rounded-lg border border-(--border-default)
                      px-4 py-2 text-sm
                      hover:bg-(--surface-hover)
                      disabled:opacity-50
                    "
                  >
                    Cancelar
                  </button>

                  <button
                    type="button"
                    disabled={
                      isMovingFolder ||
                      isBusy ||
                      isReadMode ||
                      draftFolderId === currentFolderId
                    }
                    onClick={() => {
                      void confirmFolderSelection();
                    }}
                    className="
                      rounded-lg bg-(--color-focus)
                      px-4 py-2 text-sm font-medium text-white
                      hover:opacity-90 disabled:opacity-50
                    "
                  >
                    {isMovingFolder
                      ? 'Moviendo...'
                      : 'Mover nota'}
                  </button>
                </>
              }
            >
              {folderModal.isOpen && (
                <FolderPicker
                  folders={folders}
                  value={draftFolderId}
                  onChange={setDraftFolderId}
                  defaultView="auto"
                  gridThreshold={12}
                  searchable
                  showViewToggle
                  allowNoFolder
                  disabled={isMovingFolder}
                />
              )}

              {folderError && (
                <p
                  role="alert"
                  className="
                    mt-3 rounded-lg border border-red-500/30
                    bg-red-500/10 p-3 text-sm text-red-500
                  "
                >
                  {folderError}
                </p>
              )}
            </Modal>
          </>
        }

        {selectedNote && <NoteTags noteId={selectedNote.id} tags={tags} />}
      </div>
    </header>
  );
}