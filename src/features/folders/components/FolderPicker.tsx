import { useId, useMemo, useState } from 'react';
import { Search, LayoutGrid, List, FolderMinus, FolderSearch, Check, X, LayoutTemplate } from 'lucide-react';
import type { Folder } from '../domain/Folder';
import { FolderPickerItem } from './FolderPickerItem';
import { getFolderPath } from '../utils/folder.utils';

export type FolderPickerView = 'auto' | 'grid' | 'list';

interface FolderPickerProps {
  folders: readonly Folder[];

  value: string | null;
  onChange: (folderId: string | null) => void;

  defaultView?: FolderPickerView;
  gridThreshold?: number;

  searchable?: boolean;
  showViewToggle?: boolean;
  allowNoFolder?: boolean;
  disabled?: boolean;
}

const VIEW_OPTIONS = [
  { value: 'auto', label: 'Automático', icon: LayoutTemplate },
  { value: 'grid', label: 'Cuadrícula', icon: LayoutGrid },
  { value: 'list', label: 'Listado', icon: List },
] as const;

export function FolderPicker({
  folders,
  value,
  onChange,

  defaultView = 'auto',
  gridThreshold = 12,

  searchable = true,
  showViewToggle = true,
  allowNoFolder = true,
  disabled = false,
}: Readonly<FolderPickerProps>) {
  const groupName = useId();
  const [search, setSearch] = useState('');
  const [view, setView] = useState<FolderPickerView>(defaultView);

  // Indexar las carpetas por ID.
  const folderMap = useMemo(
    () => new Map(
      folders.map(folder => [folder.id, folder])
    ), [folders],
  );

  // Preparar las rutas y ordenar las carpetas.
  const folderEntries = useMemo(() => {
    return folders
      .map(folder => ({
        folder,
        path: getFolderPath(folder, folderMap),
      }))
      .sort((a, b) =>
        a.path.localeCompare(b.path, undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      );
  }, [folders, folderMap]);

  // Buscar por nombre o ruta completa.
  const filteredFolders = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return folderEntries;

    return folderEntries.filter(({ folder, path }) =>
      folder.name.toLowerCase().includes(query) ||
      path.toLowerCase().includes(query)
    );
  }, [folderEntries, search]);

  // Determinar la distribución efectiva.
  const layout = view === 'auto'
    ? folders.length > gridThreshold
      ? 'list'
      : 'grid'
    : view;

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0  space-y-2 md:space-y-3"
    >
      <legend className="sr-only">
        Carpeta de destino
      </legend>

      {/* Buscador */}
      {searchable && (
        <div className="
          flex min-w-0 items-center gap-2
          rounded-lg border border-(--input-border)
          bg-(--input-bg) px-2
          focus-within:border-(--color-focus)
        ">
          <Search
            size={17}
            className="shrink-0 text-(--text-secondary)"
            aria-hidden="true"
          />

          <input
            type="search"
            aria-label="Buscar carpetas"
            placeholder="Buscar carpeta..."
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
            className="
              min-w-0 flex-1 bg-transparent
              py-2 text-sm outline-none
              text-(--input-text)
              placeholder:text-(--input-placeholder)
              [&::-webkit-search-cancel-button]:hidden
            "
          />

          {search && (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={() => setSearch('')}
              className="
                grid size-7 shrink-0 place-items-center
                rounded-md text-(--text-secondary)
                hover:bg-(--surface-hover)
              "
            >
              <X size={15} />
            </button>
          )}
        </div>
      )}

      {/* Contador y controles de visualización */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          aria-live="polite"
          className="text-xs text-(--text-secondary)"
        >
          {filteredFolders.length} de {folders.length} carpetas
        </span>

        {showViewToggle && (
          <div
            role="group"
            aria-label="Modo de visualización"
            className="
              inline-flex items-center gap-0.5
              rounded-lg border border-(--border-default)
              bg-(--surface-hover) p-0.5
            "
          >
            {VIEW_OPTIONS.map(option => {
              const Icon = option.icon;
              const active = view === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  title={option.label}
                  aria-label={option.label}
                  aria-pressed={active}
                  onClick={() => setView(option.value)}
                  className={[
                    'grid size-8 place-items-center',
                    'rounded-md transition-colors',
                    active
                      ? 'bg-(--surface-bg) text-(--color-focus) shadow-sm'
                      : 'text-(--text-secondary) hover:text-(--text-primary)',
                  ].join(' ')}
                >
                  <Icon size={16} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Opción independiente: Sin carpeta */}
      {allowNoFolder && (
        <label
          className={[
            'flex min-w-0 cursor-pointer items-center',
            'gap-2 rounded-md border p-3 transition-colors',
            'has-focus-visible:outline-2',
            'has-focus-visible:outline-(--color-focus)',

            value === null
              ? 'border-(--color-focus) bg-violet-500/10'
              : 'border-(--border-default) hover:bg-(--surface-hover)',
          ].join(' ')}
        >
          <input
            type="radio"
            name={groupName}
            value=""
            checked={value === null}
            onChange={() => onChange(null)}
            className="sr-only"
          />

          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--surface-hover) text-(--text-secondary)">
            <FolderMinus size={20} aria-hidden="true" />
          </span>

          <div className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-(--text-primary)">
              Sin carpeta
            </span>

            <span className="block text-xs text-(--text-secondary)">
              Mantener en el espacio principal
            </span>
          </div>

          <span
            aria-hidden="true"
            className={[
              'grid size-5 shrink-0 place-items-center',
              'rounded-full border',

              value === null
                ? 'border-(--color-focus) bg-(--color-focus) text-white'
                : 'border-(--border-strong)',
            ].join(' ')}
          >
            {value === null && <Check size={13} />}
          </span>
        </label>
      )}

      {/* Listado de carpetas */}
      {filteredFolders.length > 0 ? (
        <div
          className={
            layout === 'grid'
              ? 'grid gap-2 md:gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))]'
              : 'flex flex-col gap-1.5'
          }
        >
          {filteredFolders.map(({ folder, path }) => (
            <FolderPickerItem
              key={folder.id}
              folder={folder}
              path={path}
              name={groupName}
              selected={value === folder.id}
              layout={layout}
              disabled={disabled}
              onSelect={onChange}
            />
          ))}
        </div>
      ) : (
        <div className="
          flex flex-col items-center justify-center
          gap-2 rounded-xl border border-dashed
          border-(--border-default) px-4 py-10
          text-center
        ">
          <FolderSearch
            size={36}
            className="text-(--text-secondary)"
            aria-hidden="true"
          />

          <p className="text-sm font-medium">
            {search
              ? 'No se encontraron carpetas'
              : 'Todavía no tienes carpetas'}
          </p>

          <p className="text-xs text-(--text-secondary)">
            {search
              ? 'Intenta utilizar otro término de búsqueda.'
              : 'Puedes mantener tu nota sin carpeta.'}
          </p>

          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="
                text-sm text-(--color-focus)
                hover:underline
              "
            >
              Limpiar búsqueda
            </button>
          )}
        </div>
      )}
    </fieldset>
  );
}