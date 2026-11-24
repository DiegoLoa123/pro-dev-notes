import { Navigate, Route, Routes } from 'react-router-dom';
import { NoteManager } from "../features/notes/components/NoteManager";
import { NotFoundPage } from "../shared/components/NotFoundPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/notes" replace />} />

      <Route path="/notes" element={<NoteManager />} />
      <Route path="/notes/:noteId" element={<NoteManager />} />

      <Route path="/trash" element={<NoteManager />} />
      <Route path="/trash/:noteId" element={<NoteManager />} />

      {/* Ruta 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App