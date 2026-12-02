import { Link } from 'react-router-dom';
import { Plus, ArrowUpRight, FolderOpen, FolderIcon, ChevronRight, ChevronDown, Eye, FileText } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import type { Folder } from '../domain/Folder';
import type { Note } from '../../notes/domain/Note';

import { noteService } from '../../notes/services/note.service';
import { folderService } from '../services/folder.service';
import { ActionDropdown } from "../../../shared/UI/ActionDropdown";

interface FolderSidebarProps {
  folders: Folder[];
  notes: Note[];
  selectedFolderId: string | null | undefined;
  selectedNoteId: string | null;
  onSelectFolder: (folderId: string | null | undefined) => void;
  onSelectNote: (note: Note) => void;
  onMoveNoteToTrash: (note: Note) => Promise<void>;
}

export function FolderSidebar({
  folders,
  notes,
  selectedFolderId,
  selectedNoteId,
  onSelectFolder,
  onSelectNote,
  onMoveNoteToTrash,
}: Readonly<FolderSidebarProps>) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  //const [showUnfiled, setShowUnfiled] = useState(true);
  const [showOrphans, setShowOrphans] = useState(true);

  const folderIds = useMemo(
    () => new Set(folders.map((folder) => folder.id)),
  [folders]);

  const notesByFolder = useMemo(() => {
    const result = new Map<string, Note[]>();
    if (!notes) return result;

    for (const note of notes) {
      if (!note.folderId) continue;

      const current = result.get(note.folderId) ?? [];
      current.push(note);
      result.set(note.folderId, current);
    }

    return result;
  }, [notes]);

  const unfiledNotes = notes?.filter((note) => note.folderId === null);
  const orphanNotes = notes?.filter(
    (note) => note.folderId !== null && !folderIds.has(note.folderId),
  );

  const getChildren = (parentId: string | null) =>
    folders.filter((folder) => {
      if (parentId === null) {
        return (
          folder.parentId === null ||
          !folderIds.has(folder.parentId)
        );
      }

      return folder.parentId === parentId;
    });

  const countNotes = (
    folderId: string,
    visited = new Set<string>(),
  ): number => {
    if (visited.has(folderId)) return 0;

    const nextVisited = new Set(visited);
    nextVisited.add(folderId);
    const directCount = notesByFolder.get(folderId)?.length ?? 0;
    const childrenCount = getChildren(folderId).reduce(
      (total, child) => total + countNotes(child.id, nextVisited), 0,
    );

    return directCount + childrenCount;
  };

  const runAction = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      console.error(error);

      window.alert(
        error instanceof Error
          ? error.message : 'Ocurrió un error.',
      );
    }
  };

  const handleFolderCreate = (parentId: string | null) => {
    const name = window.prompt(
      parentId
        ? 'Nombre de la subcarpeta'
        : 'Nombre de la carpeta',
    );

    if (!name?.trim()) return;

    void runAction(async () => {
      await folderService.createFolder(name, parentId);
    });
  };

  const handleFolderRename = (folder: Folder) => {
    const name = window.prompt('Nuevo nombre', folder.name);
    if (!name?.trim()) return;

    void runAction(async () => {
      await folderService.renameFolder(folder.id, name);
    });
  };

  const handleFolderDelete = (folder: Folder) => {
    const confirmed = window.confirm(
      `¿Eliminar la carpeta "${folder.name}"?\n\n` +
      'Las notas quedarán sin carpeta y las subcarpetas subirán un nivel.',
    );

    if (!confirmed) return;

    void runAction(async () => {
      await folderService.deleteFolder(folder.id);

      if (selectedFolderId === folder.id) {
        onSelectFolder(undefined);
      }
    });
  };

  
  const toggle = (id: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleNoteRename = (note: Note) => {
    const nombre = window.prompt('Nuevo nombre', note.title);
    if (!nombre?.trim()) return;

    void runAction(async () => {
      await noteService.updateNote(note.id, {title:nombre});
    });
  };

  const renderNote = (note: Note): ReactNode => {
    const isSelected = selectedNoteId === note.id;
    const noteStyle = "shrink-0 opacity-70 " + (isSelected ? "fill-current" : "");
    const bgSelected = isSelected
        ? 'bg-violet-200 font-medium text-purple-900'
        : 'bg-(--btn-3-bg) hover:bg-(--btn-3-hover)';
    const bgStyle = "flex min-w-0 items-center rounded-md " + bgSelected;
    return (
      <div className={bgStyle}>
        <button
          type="button"
          onClick={() => onSelectNote(note)}
          aria-current={isSelected ? 'page' : undefined}
          className='flex min-w-0 flex-1 items-center gap-2 text-left text-sm pl-2 py-1'
        >
          <FileText size={15} className={noteStyle} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{note.title || 'Sin título'}</span>
        </button>

        <ActionDropdown
          label={`Opciones de nota ${note.title}`}
          title={note.title}
          items={[
            { id: 'rename', label: 'Renombrar', icon: '✏️', onSelect: () => handleNoteRename(note) },
            { id: 'like', label: 'Me gusta', icon: '👍', onSelect: () => console.log("like") },
            { id: 'separator', type: 'separator' },
            { id: 'delete', label: 'Papelera', icon: '🗑️', variant: 'danger', onSelect: () => void onMoveNoteToTrash(note) },
          ]}
        />
      </div>
    );
  };

  const renderFolder = (
    folder: Folder,
    visited = new Set<string>(),
  ): ReactNode => {
    if (visited.has(folder.id)) return null;

    const nextVisited = new Set(visited);
    nextVisited.add(folder.id);

    //const collapsed = false;
    const isCollapsed = collapsed.has(folder.id);
    const directNotes = notesByFolder.get(folder.id) ?? [];
    const children = getChildren(folder.id);

    return (
      <div key={folder.id} className="min-w-0">
        <div className="bg-(--btn-3-bg) hover:bg-(--btn-3-hover) flex items-center rounded-sm">
          <button
            type="button"
            onClick={() => {
              toggle(folder.id)
              onSelectFolder(folder.id)
            }}
            aria-expanded={!isCollapsed}
            aria-label={`${isCollapsed ? 'Expandir' : 'Contraer'} ${folder.name}`}
            className='flex flex-1 items-center gap-1 rounded-md pl-2 text-left text-sm'
          >
            {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
            <FolderIcon size={16} className="shrink-0 text-(--color-focus)" aria-hidden="true" />
            <span className="truncate">{folder.name}</span>
            <span className="text-xs text-gray-500">
              ({countNotes(folder.id)})
            </span>
          </button>

          <ActionDropdown
            label={`Opciones de carpeta ${folder.name}`}
            title={folder.name}
            items={[
              //{ id: 'view', label: 'Visitar', icon: <Eye/>, onSelect: () => console.log("visitar") },
              { id: 'create', label: 'Nueva subcarpeta', icon: '📁', onSelect: () => handleFolderCreate(folder.id) },
              { id: 'rename', label: 'Renombrar', icon: '✏️', onSelect: () => handleFolderRename(folder) },
              { id: 'separator', type: 'separator' },
              { id: 'delete', label: 'Eliminar carpeta', icon: '🗑️', variant: 'danger', onSelect: () => handleFolderDelete(folder) },
            ]}
          />
        </div>

        {!isCollapsed && (
          <div className="space-y-1 mt-1 border-l pl-1.5 border-(--border-strong)">
            {children.map((child) => renderFolder(child, nextVisited))}
            {directNotes.map(renderNote)}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="bg-(--surface-bg) rounded-md shadow-sm shadow-(color:--shadow-1)">
      <div className="flex items-center gap-1.5 p-1">
        <Link
          to="#"
          className='group flex flex-1 items-center gap-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)'
        >
          <span className="bg-(--btn-2-bg) grid size-9 place-items-center rounded-md text-(--item-selected-text)" aria-hidden="true">
            <FolderOpen size={18} />
          </span>
          <div>
            <span className="flex items-center gap-1 text-sm font-semibold text-(--text-primary) group-hover:text-(--color-focus)">
              Carpetas ({folders.length}) <ArrowUpRight size={13} aria-hidden="true" className="opacity-60" />
            </span>
            <span className="block truncate text-[11px] text-(--text-muted)">Explorar carpetas</span>
          </div>
        </Link>
        
        <button
          type="button"
          onClick={() => handleFolderCreate(null)}
          title="crear"
          aria-label="crear"
          className="grid size-7 shrink-0 place-items-center rounded-md bg-(--btn-1-bg) text-(--btn-1-text) hover:bg-(--btn-1-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)"
        >
          <Plus size={18} />
        </button>
      </div>

      <hr className='border-(--shadow-1) pb-1'/>
      <div className="space-y-1 p-1">
        {getChildren(null).map((f) => renderFolder(f))}
        {unfiledNotes?.map(renderNote)}
      </div>

      {orphanNotes?.length > 0 && (
        <div className="border-t border-amber-200 pt-2">
          <button
            type="button"
            onClick={() => setShowOrphans((value) => !value)}
            aria-expanded={showOrphans}
            className="w-full rounded-md px-2 py-2 text-left text-sm text-amber-700"
          >
            {showOrphans ? '▾' : '▸'} ⚠ Notas huérfanas
            ({orphanNotes.length})
          </button>

          {showOrphans && (
            <div className="ml-3 border-l border-amber-200 pl-2">
              {orphanNotes.map(renderNote)}
            </div>
          )}
        </div>
      )}
    </section>
  );
}