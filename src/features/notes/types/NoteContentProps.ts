
import type { Note } from '../domain/Note';
import type { Folder } from '../../folders/domain/Folder';
import type { Tag } from '../../tags/domain/Tag';

export interface NoteContentProps {
  viewMode: 'notes' | 'trash';

  notes: Note[];
  deletedNotes: Note[];
  folders: Folder[];
  tags: Tag[];

  selectedNoteId: string | null;

  notesTitle: string;
  notesContent: string;

  isDirty: boolean;
  isSaving: boolean;
  isReadMode: boolean;
  isBusy: boolean;

  saveError: string | null;
  waitingForContent: boolean;

  backHistory: string[];
  forwardHistory: string[];
  /** Cambia cuando debe montarse una instancia limpia de TipTap. */
  editorEpoch: number;

  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;

  onToggleReadMode: () => void;

  onBack: () => void;
  onForward: () => void;

  onMoveToTrash: (note: Note) => Promise<void>;
  onRestore: (noteId: string) => Promise<void>;
  onDeletePermanently: (noteId: string) => Promise<void>;

  onMoveNote: (folderId: string | null) => Promise<void>;
  onOpenLinkedNote: (noteId: string) => void;
}