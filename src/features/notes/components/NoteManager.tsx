import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import { useNoteEditorState } from '../../editor/hooks/useNoteEditorState';
import type { Note } from '../domain/Note';
import { noteService } from '../services/note.service';
import { folderService } from '../../folders/services/folder.service';
import { tagService } from '../../tags/services/tag.service';
import { interlinkService } from '../../interlinks/services/interlink.service';

import NotesHeader from './NotesHeader';
import MenuSidebar from './MenuSidebar';
import NoteContent from './NoteContent';

type ViewMode = | 'notes' | 'trash';

interface DraftSnapshot {
  /** Identifica la instancia de edición; evita que termine un save de otra nota. */
  session: number;
  revision: number;
  noteId: string | null;
  title: string;
  content: string;
  dirty: boolean;
}

const hasRealContent = (html: string): boolean => html
  .replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ')
  .trim().length > 0;

export function NoteManager() {
  //const [viewMode, setViewMode] = useState<'notes' | 'trash'>('notes');
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<'notePathId' | 'noteId'>();

  const viewMode: ViewMode = location.pathname.startsWith('/trash') ? 'trash' : 'notes';
  const routeIdMatch = /^\/(?:notes|trash)\/([^/]+)\/?$/.exec(location.pathname);
  const routeNoteId = params.notePathId ?? params.noteId ?? routeIdMatch?.[1] ?? null;

  const {
    selectedNoteId, setSelectedNoteId,

    notesTitle, setNotesTitle,
    notesContent, setNotesContent,

    isDirty, setIsDirty,
    isSaving, setIsSaving,
    saveError, setSaveError,
    isReadMode, setIsReadMode,

    backHistory, setBackHistory,
    forwardHistory, setForwardHistory,

    resetEditor,
    handleTitleChange,
    handleContentChange,
  } = useNoteEditorState();

  // Los undefined de useLiveQuery significan "cargando", no "sin notas".
  const notesResult = useLiveQuery(() => noteService.getNotes(), []);
  const deletedNotesResult = useLiveQuery(() => noteService.getDeletedNotes(), []);
  const foldersResult = useLiveQuery(() => folderService.getFolders(), []);
  const tagsResult = useLiveQuery(() => tagService.getTags(), []);

  const notes = notesResult ?? [];
  const deletedNotes = deletedNotesResult ?? [];
  const folders = foldersResult ?? [];
  const tags = tagsResult ?? [];

  const [folderFilter, setFolderFilter] = useState<string | null | undefined>(undefined);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [editorEpoch, setEditorEpoch] = useState<number>(0);

  
  const sidebar = {
    close: () => { setSidebarOpen(false) },
    open: () => { setSidebarOpen(true) },
  }

  const folderFilterRef = useRef(folderFilter);
  const selectFolder = (id: string | null | undefined) => {
    folderFilterRef.current = id;
    setFolderFilter(id);
  };

  // Ref de coordinación asíncrona: NO es una segunda fuente de estado visual.
  // Se actualiza en los eventos antes de que React termine de renderizar.
  const draftRef = useRef<DraftSnapshot>({
    session: 0, revision: 0, noteId: null, title: '', content: '', dirty: false,
  });
  const savePromiseRef = useRef<Promise<void> | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transitionLockedRef = useRef(false);
  const hydratedPathRef = useRef<string | null>(null);

  const noteIdsByTag = useLiveQuery(() =>
    tagFilter
      ? tagService.getNoteIdsByTag(tagFilter)
      : Promise.resolve<string[]>([]),
  [tagFilter], []);

  const visibleNotes = useMemo(() => {
    if (!tagFilter) return notes;
    const allowedIds = new Set(noteIdsByTag);
    return notes.filter((n) => allowedIds.has(n.id));
  }, [notes, tagFilter, noteIdsByTag]);
  
  const cancelAutosaveTimer = useCallback(() => {
    if (saveTimeoutRef.current !== null) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
  }, []);

  const clearEditor = useCallback(() => {
    cancelAutosaveTimer();
    draftRef.current = {
      session: draftRef.current.session + 1,
      revision: 0, noteId: null, title: '', content: '', dirty: false,
    };
    resetEditor();
    setEditorEpoch(value => value + 1); // Limpia también el documento interno de TipTap.
  }, [cancelAutosaveTimer, resetEditor]);
  
  const activateNote = useCallback((note: Note, readOnly = false) => {
    cancelAutosaveTimer();
    draftRef.current = {
      session: draftRef.current.session + 1,
      revision: 0, noteId: note.id,
      title: note.title, content: note.content, dirty: false,
    };
    setSelectedNoteId(note.id);
    setNotesTitle(note.title);
    setNotesContent(note.content);
    setIsDirty(false);
    setIsSaving(false);
    setSaveError(null);
    setIsReadMode(readOnly);
    setEditorEpoch(value => value + 1);
  }, [
    cancelAutosaveTimer,
    setSelectedNoteId,
    setNotesTitle,
    setNotesContent,
    setIsDirty,
    setIsSaving,
    setSaveError,
    setIsReadMode
  ]);

  const editTitle = (value: string) => {
    if (value === draftRef.current.title) return;
    draftRef.current = {
      ...draftRef.current,
      revision: draftRef.current.revision + 1,
      title: value, dirty: true,
    };
    handleTitleChange(value);
  };

  const editContent = (value: string) => {
    // Solo un cambio real del usuario ensucia el borrador (nunca el montaje/normalización del editor).
    if (value === draftRef.current.content) return;
    draftRef.current = {
      ...draftRef.current,
      revision: draftRef.current.revision + 1,
      content: value, dirty: true,
    };
    handleContentChange(value);
  };
  
  /** Guarda una captura concreta. Si llega otra edición, no marca como guardada la nueva. */
  const persistSnapshot = useCallback(async (snapshot: DraftSnapshot) => {
    setIsSaving(true);
    setSaveError(null);
    try {
      let persistedId = snapshot.noteId;
      if (persistedId) {
        await noteService.updateNote(persistedId, {
          title: snapshot.title,
          content: snapshot.content,
        });
      } else {
        const initialFolderId = typeof folderFilterRef.current === 'string'
          ? folderFilterRef.current : null;
        const created = await noteService.createNote(
          snapshot.title, snapshot.content, initialFolderId,
        );
        persistedId = created.id;
        // Registrar el ID ANTES de sincronizar links. Evita duplicados si falla syncFromContent.
        if (draftRef.current.session === snapshot.session) {
          draftRef.current = { ...draftRef.current, noteId: persistedId };
          setSelectedNoteId(persistedId);
          const path = `/notes/${persistedId}`;
          hydratedPathRef.current = path;
          navigate(path, { replace: true });
        }
      }

      await interlinkService.syncFromContent(persistedId, snapshot.content);
      if (draftRef.current.session === snapshot.session &&
          draftRef.current.revision === snapshot.revision) {
        draftRef.current = { ...draftRef.current, dirty: false };
        setIsDirty(false);
      }
    } finally {
      setIsSaving(false);
    }
  }, [navigate, setIsSaving, setSaveError, setSelectedNoteId, setIsDirty]);
  
  /** Espera cualquier save activo y persiste todas las revisiones hasta quedar al día. */
  const flushDraft = useCallback(async (): Promise<boolean> => {
    try {
      while (true) {
        if (savePromiseRef.current) {
          await savePromiseRef.current;
          continue;
        }
        const snapshot = { ...draftRef.current };
        if (!snapshot.dirty) return true;
        // Un borrador nuevo no se guarda hasta tener contenido real.
        if (!snapshot.noteId && !hasRealContent(snapshot.content)) return false;

        let task: Promise<void>;
        task = persistSnapshot(snapshot).finally(() => {
          if (savePromiseRef.current === task) savePromiseRef.current = null;
        });
        savePromiseRef.current = task;
        await task;
      }
    } catch (error) {
      console.error('Error guardando nota:', error);
      setSaveError(error instanceof Error ? error.message : 'No se pudo guardar la nota.');
      return false;
    }
  }, [persistSnapshot, setSaveError]);
  
  const saveBeforeLeaving = useCallback(async (): Promise<boolean> => {
    cancelAutosaveTimer();
    const snapshot = draftRef.current;
    if (!snapshot.dirty) {
      // También esperar un save que todavía esté en vuelo.
      if (savePromiseRef.current) return flushDraft();
      return true;
    }
    if (!snapshot.noteId && !hasRealContent(snapshot.content)) {
      return window.confirm('Esta nota nueva no tiene contenido guardable. ¿Descartar el borrador?');
    }
    return flushDraft();
  }, [cancelAutosaveTimer, flushDraft]);
  
  // Debounce: una única instancia, siempre en el componente dueño del editor.
  useEffect(() => {
    cancelAutosaveTimer();
    if (!isDirty || viewMode === 'trash') return;
    const timeout = setTimeout(() => {
      if (saveTimeoutRef.current === timeout) saveTimeoutRef.current = null;
      void flushDraft();
    }, 1000);
    saveTimeoutRef.current = timeout;
    return () => {
      clearTimeout(timeout);
      if (saveTimeoutRef.current === timeout) saveTimeoutRef.current = null;
    };
  }, [
    isDirty,
    notesTitle,
    notesContent,
    selectedNoteId,
    viewMode,
    flushDraft, cancelAutosaveTimer
  ]);
  
  const runTransition = useCallback(async (operation: () => Promise<void>) => {
    if (transitionLockedRef.current) return;
    transitionLockedRef.current = true;
    setIsBusy(true);
    try {
      await operation();
    } catch (error) {
      console.error('Error en operación de notas:', error);
      const message = error instanceof Error ? error.message : 'Ocurrió un error.';
      setSaveError(message);
      window.alert(message);
    } finally {
      transitionLockedRef.current = false;
      setIsBusy(false);
    }
  }, [setSaveError]);

  const navigateToNote = (note: Note, readOnly = false) => {
    activateNote(note, readOnly);
    const path = `/notes/${note.id}`;
    hydratedPathRef.current = path;
    navigate(path);
    setSidebarOpen(false);
  };

  const handleNewNote = async () => runTransition(async () => {
    if (!(await saveBeforeLeaving())) return;
    clearEditor();
    hydratedPathRef.current = '/notes';
    navigate('/notes');
    setSidebarOpen(false);
  });

  const handleSelectNote = async (note: Note) => runTransition(async () => {
    // No rehidratar la nota abierta desde un objeto viejo del sidebar.
    if (viewMode === 'notes' && draftRef.current.noteId === note.id) {
      if (!(await saveBeforeLeaving())) return;
      setIsReadMode(false);
      setBackHistory([]);
      setForwardHistory([]);
      setSidebarOpen(false);
      return;
    }
    if (viewMode === 'trash') {
      if (!(await saveBeforeLeaving())) return;
      activateNote(note);
      setBackHistory([]);
      setForwardHistory([]);
      const path = `/trash/${note.id}`;
      hydratedPathRef.current = path;
      navigate(path);
    } else {
      if (!(await saveBeforeLeaving())) return;
      navigateToNote(note);
      setBackHistory([]);
      setForwardHistory([]);
    }
    setSidebarOpen(false);
  });

  const handleNoteMoveToTrash = async (note: Note) => runTransition(async () => {
    const isCurrent = draftRef.current.noteId === note.id && viewMode === 'notes';
    if (isCurrent && !(await saveBeforeLeaving())) return;
    await noteService.moveToTrash(note.id);
    if (isCurrent) {
      clearEditor();
      hydratedPathRef.current = '/notes';
      navigate('/notes', { replace: true });
    }
  });

  const handleRestore = async (id: string) => runTransition(async () => {
    await noteService.restoreNote(id);
    if (viewMode === 'trash' && draftRef.current.noteId === id) {
      clearEditor();
      hydratedPathRef.current = '/notes';
      navigate('/notes', { replace: true });
    }
  });

  const handleDeletePermanently = async (id: string) => {
    if (!window.confirm('¿Eliminar esta nota definitivamente?')) return;
    await runTransition(async () => {
      await noteService.deletePermanently(id);
      if (viewMode === 'trash' && draftRef.current.noteId === id) {
        clearEditor();
        hydratedPathRef.current = '/trash';
        navigate('/trash', { replace: true });
      }
    });
  };

  const handleMoveNote = async (folderId: string | null) => runTransition(async () => {
    const currentId = draftRef.current.noteId;
    if (!currentId || !(await saveBeforeLeaving())) return;
    await noteService.moveNoteToFolder(currentId, folderId);
    selectFolder(folderId);
  });

  const handleOpenLinkedNote = (targetId: string) => {
    void runTransition(async () => {
      const target = notes.find(note => note.id === targetId);
      if (!target) {
        window.alert('⚠ El enlace está roto. La nota destino ya no existe.');
        return;
      }
      if (!(await saveBeforeLeaving())) return;
      const previousId = draftRef.current.noteId;
      if (previousId === targetId) {
        setIsReadMode(true);
        return;
      }
      if (previousId && previousId !== targetId) {
        setBackHistory(history => [...history, previousId]);
      }
      setForwardHistory([]);
      navigateToNote(target, true);
    });
  };

  const handleBack = () => {
    void runTransition(async () => {
      const previousId = backHistory.at(-1);
      const previous = notes.find(note => note.id === previousId);
      if (!previous || !(await saveBeforeLeaving())) return;
      const currentId = draftRef.current.noteId;
      setBackHistory(history => history.slice(0, -1));
      if (currentId) setForwardHistory(history => [currentId, ...history]);
      navigateToNote(previous, true);
    });
  };

  const handleForward = () => {
    void runTransition(async () => {
      const nextId = forwardHistory[0];
      const next = notes.find(note => note.id === nextId);
      if (!next || !(await saveBeforeLeaving())) return;
      const currentId = draftRef.current.noteId;
      setForwardHistory(history => history.slice(1));
      if (currentId) setBackHistory(history => [...history, currentId]);
      navigateToNote(next, true);
    });
  };

  useEffect(() => {
    const path = location.pathname;
    if (hydratedPathRef.current === path) return;
    if (notesResult === undefined || deletedNotesResult === undefined) return;

    let cancelled = false;
    const hydrateFromRoute = async () => {
      const previousPath = hydratedPathRef.current;
      if (!(await saveBeforeLeaving())) {
        if (!cancelled) navigate(previousPath ?? '/notes', { replace: true });
        return;
      }
      if (cancelled) return;

      if (routeNoteId) {
        const source = viewMode === 'trash' ? deletedNotes : notes;
        const target = source.find(note => note.id === routeNoteId);
        if (!target) {
          clearEditor();
          hydratedPathRef.current = viewMode === 'trash' ? '/trash' : '/notes';
          navigate(hydratedPathRef.current, { replace: true });
          return;
        }
        activateNote(target);
      } else {
        clearEditor();
      }
      setBackHistory([]);
      setForwardHistory([]);
      hydratedPathRef.current = path;
    };
    void hydrateFromRoute();
    return () => { cancelled = true; };
  }, [
    location.pathname,
    routeNoteId,
    viewMode,
    notes,
    deletedNotes,
    notesResult,
    deletedNotesResult,
    saveBeforeLeaving,
    navigate,
    activateNote,
    clearEditor,
    setBackHistory,
    setForwardHistory
  ]);
  
  const waitingForContent = isDirty && !selectedNoteId && !hasRealContent(notesContent);

  return (
    <main className="bg-(--app-bg) flex h-dvh flex-col text-(--text-basic)">
      <NotesHeader
        sidebar={sidebar}
        onNewNote={() => { void handleNewNote(); }}
      />

      <section className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)]">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Cerrar explorador"
            onClick={() => sidebar.close()}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
        )}

        <MenuSidebar
          viewMode={viewMode}
          notes={visibleNotes}
          deletedNotes={deletedNotes}
          folders={folders}
          tags={tags}
          selectedNoteId={selectedNoteId}
          folderFilter={folderFilter}
          tagFilter={tagFilter}
          isSidebarOpen={sidebarOpen}
          onSelectFolder={setFolderFilter}
          onSelectTag={setTagFilter}
          onSelectNote={handleSelectNote}
          onMoveNoteToTrash={handleNoteMoveToTrash}
        />

        <NoteContent
          viewMode={viewMode}
          notes={notes}
          deletedNotes={deletedNotes}
          folders={folders}
          tags={tags}

          selectedNoteId={selectedNoteId}

          notesTitle={notesTitle}
          notesContent={notesContent}

          isDirty={isDirty}
          isSaving={isSaving}
          isReadMode={isReadMode}
          isBusy={isBusy}

          saveError={saveError}
          waitingForContent={waitingForContent}
          
          backHistory={backHistory}
          forwardHistory={forwardHistory}
          editorEpoch={editorEpoch}
          onTitleChange={editTitle}
          onContentChange={editContent}
          onToggleReadMode={() => setIsReadMode(v => !v)}

          onBack={handleBack}
          onForward={handleForward}
          
          onMoveToTrash={handleNoteMoveToTrash}
          onRestore={handleRestore}
          onDeletePermanently={handleDeletePermanently}
          onMoveNote={handleMoveNote}
          onOpenLinkedNote={handleOpenLinkedNote}
        />
      </section>
    </main>
  );
}