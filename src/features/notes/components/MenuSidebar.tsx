import { Link } from 'react-router-dom';
import { Landmark, File, Heart, Search, Trash2 } from 'lucide-react';
import type { Note } from '../domain/Note';
import type { Folder } from '../../folders/domain/Folder';
import type { Tag } from '../../tags/domain/Tag';

import { FolderSidebar } from '../../folders/components/FolderSidebar';
import { TagManager } from '../../tags/components/TagManager';

interface NotesSidebarProps {
  viewMode: 'notes' | 'trash';

  notes: Note[];
  deletedNotes: Note[];

  folders: Folder[];
  tags: Tag[];

  selectedNoteId: string | null;
  folderFilter: string | null | undefined;
  tagFilter: string | null;
  isSidebarOpen: boolean;

  onSelectFolder: (id: string | null | undefined) => void;
  onSelectTag: (id: string | null) => void;
  onSelectNote: (note: Note) => void;
  onMoveNoteToTrash: (note: Note) => Promise<void>;
}

export default function MenuSidebar({
  viewMode,
  notes,
  deletedNotes,
  folders,
  tags,
  selectedNoteId,
  folderFilter,
  tagFilter,
  isSidebarOpen,
  onSelectFolder,
  onSelectTag,
  onSelectNote,
  onMoveNoteToTrash,
}: Readonly<NotesSidebarProps>) {
  if (viewMode === 'trash') {
    return (
      <section className="min-h-0 overflow-y-auto">
        <h2 className="mb-3 font-semibold">
          Papelera ({deletedNotes.length})
        </h2>

        <div className="space-y-1">
          {deletedNotes.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note)}
              className={[
                'w-full truncate rounded-md px-3 py-2 text-left text-sm',
                selectedNoteId === note.id
                  ? 'bg-violet-100 font-medium'
                  : 'hover:bg-gray-100',
              ].join(' ')}
            >
              📄 {note.title || 'Sin título'}
            </button>
          ))}

          {deletedNotes.length === 0 && (
            <p className="text-sm text-gray-500">
              La papelera está vacía.
            </p>
          )}
        </div>
      </section>
    );
  }

  return (
    <aside
      className={[
        'flex min-h-0 flex-col gap-2 bg-(--sidebar-bg) p-2 md:p-3',
        'fixed inset-y-0 left-0 z-40 h-dvh w-[min(86vw,320px)] shadow-xl transition-transform duration-200',
        'lg:static lg:z-auto lg:h-auto lg:w-auto lg:translate-x-0 lg:shadow-none',
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
      ].join(' ')}
    >
      <div className="flex min-h-0 flex-col gap-2">
        <Link
          to="#"
          className='group flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)'
        >
          <span className="bg-(--btn-2-bg) grid size-9 place-items-center rounded-md text-(--item-selected-text)" aria-hidden="true">
            <Landmark size={20} />
          </span>
          <div>
            <span className="flex items-center gap-1 text-sm font-semibold text-(--text-primary) group-hover:text-(--color-focus)">
              Mi espacio
            </span>
            <span className="block truncate text-[11px] text-(--text-muted)">Pro Dev Notes</span>
          </div>
        </Link>
        {/* 
          <div className="flex items-center gap-1.5">
            <Link
              to="#"
              className='group flex flex-1 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)'
            >
              <span className="bg-(--btn-2-bg) grid size-9 place-items-center rounded-md text-(--item-selected-text)" aria-hidden="true">
                <Landmark size={20} />
              </span>
              <div>
                <span className="flex items-center gap-1 text-sm font-semibold text-(--text-primary) group-hover:text-(--color-focus)">
                  Mi espacio
                </span>
                <span className="block truncate text-[11px] text-(--text-muted)">Pro Dev Notes</span>
              </div>
            </Link>

            <button
              type="button"
              //onClick={onClose}
              aria-label="Cerrar explorador"
              className="grid p-2 place-items-center rounded-md bg-(--app-bg) hover:bg-(--header-bg) hover:text-white"
            >
              <PanelLeftClose size={20} />
            </button>
          </div>
        */}

        <hr className='border-(--color-blockquote-border)'/>
        <label className='flex items-center rounded-md bg-(--surface-bg) shadow-sm shadow-(color:--shadow-1)'>
          <input
            //onClick={onClose}
            className="w-full pl-2 text-sm"
            type="text"
            placeholder="Buscar nota..."
          />
          <button
            type="button"
            //onClick={onClose}
            aria-label="Cerrar explorador"
            className="grid size-9 place-items-center"
          >
            <Search size={17} aria-hidden="true" />
          </button>
        </label>

        <Link
          to='#'
          //onClick={selectAll}
          className="bg-(--btn-4-bg) hover:bg-(--btn-4-hover) text-sm text-left text-(--item-selected-text) hover:text-white w-full flex items-center gap-2 px-2 py-1.5 rounded-md"
        >
          <File size={17} aria-hidden="true" className='fill-current'/>
          <span className="flex-1">Todas las notas</span>
          <span className="text-sm">({notes.length})</span>
        </Link>

        <Link
          to='#'
          //onClick={selectAll}
          className="bg-(--btn-4-bg) hover:bg-(--btn-4-hover) text-sm text-left text-(--item-selected-text) hover:text-white w-full flex items-center gap-2 px-2 py-1.5 rounded-md"
        >
          <Heart size={17} aria-hidden="true" className='fill-current'/>
          <span className="flex-1">Favoritos</span>
          <span className="text-sm">(0)</span>
        </Link>

        <hr className='border-(--color-blockquote-border)'/>
      </div>

      <div
        role="region"
        tabIndex={0}
        aria-label="Carpetas y etiquetas"
        className={[
          '-mx-3 min-h-0 flex-1 space-y-2 px-3 py-1',
            isSidebarOpen ? 'overflow-y-auto' : 'overflow-y-hidden',
        ].join(' ')}
      >
        <FolderSidebar
          folders={folders}
          notes={notes}
          selectedFolderId={folderFilter}
          selectedNoteId={selectedNoteId}
          onSelectFolder={onSelectFolder}
          onSelectNote={onSelectNote}
          onMoveNoteToTrash={onMoveNoteToTrash}
        />
        
        <TagManager
          tags={tags}
          selectedTagId={tagFilter}
          onSelectTag={onSelectTag}
        />
      </div>

      <div className="shrink-0 border-t border-(--color-blockquote-border) pt-2">
        <Link
          to="/trash"
          //onClick={selectAll}
          className="bg-(--btn-4-bg) hover:bg-(--btn-4-hover) text-sm text-left text-(--item-selected-text) hover:text-white w-full flex items-center gap-2 px-2 py-1.5 rounded-md"
        >
          <Trash2 size={17} aria-hidden="true" />
          <span className="flex-1">Papelera</span>
          <span className="text-sm">({deletedNotes.length})</span>
        </Link>
      </div>
    </aside>
  );
}