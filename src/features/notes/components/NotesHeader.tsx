interface NotesHeaderProps {
  sidebar: {
    open: () => void;
    close: () => void;
  };
  onNewNote: () => void;
}

export default function NotesHeader({
  sidebar,
  onNewNote,
}: Readonly<NotesHeaderProps>) {
  return (
    <header className="bg-(--header-bg) w-full text-white flex items-center justify-between gap-3 py-2 px-3 lg:px-4 z-30 lg:min-h-16">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="max-sm:hidden text-xl font-bold sm:text-2xl">
          📚 Pro Dev Notes
        </h1>

        <button
          type="button"
          onClick={onNewNote}
          className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700"
        >
          + Nueva nota
        </button>

        {/*
      <nav
        aria-label="Navegación principal"
        className="flex flex-wrap items-center gap-2"
      >
        <NavLink to="/notes" className={navClass}>
          Notas
        </NavLink>
        <NavLink to="/trash" className={navClass}>
          Papelera
        </NavLink>

        <button
          type="button"
          onClick={onNewNote}
          className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700"
        >
          + Nueva nota
        </button>
      </nav>
      */}
      </div>

      <button
        type="button"
        onClick={() => sidebar.open()}
        aria-label="Abrir explorador"
        aria-expanded={false}
        className="text-xl lg:hidden"
      >
        ☰
      </button>
    </header>
  );
}