import { useCallback, useState } from 'react';

export function useNoteEditorState() {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  const [notesTitle, setNotesTitle] = useState('');
  const [notesContent, setNotesContent] = useState('');

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [isReadMode, setIsReadMode] = useState(false);
  const [backHistory, setBackHistory] = useState<string[]>([]);
  const [forwardHistory, setForwardHistory] = useState<string[]>([]);

  const resetEditor = useCallback(() => {
    setSelectedNoteId(null);
    setNotesTitle('');
    setNotesContent('');

    setIsDirty(false);
    setIsSaving(false);
    setSaveError(null);

    setIsReadMode(false);
    setBackHistory([]);
    setForwardHistory([]);
  }, []);

  const handleTitleChange = useCallback((value: string) => {
    setNotesTitle(value);
    setIsDirty(true);
    setSaveError(null);
  }, []);

  const handleContentChange = useCallback((value: string) => {
    setNotesContent(value);
    setIsDirty(true);
    setSaveError(null);
  }, []);

  return {
    selectedNoteId, setSelectedNoteId,

    notesTitle, setNotesTitle,
    notesContent, setNotesContent,

    isDirty, setIsDirty,
    isSaving, setIsSaving,
    saveError, setSaveError,
    isReadMode, setIsReadMode,

    backHistory, setBackHistory,
    forwardHistory, setForwardHistory,

    resetEditor, handleTitleChange, handleContentChange,
  };
}