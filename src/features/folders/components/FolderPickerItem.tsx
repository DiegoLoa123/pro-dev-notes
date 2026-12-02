import { Folder as FolderIcon, FolderTree, FolderOpen, Check } from 'lucide-react';
import type { Folder } from '../domain/Folder';

interface FolderPickerItemProps {
  folder: Folder;
  path: string;
  selected: boolean;
  name: string;
  layout: 'grid' | 'list';
  disabled?: boolean;
  onSelect: (folderId: string) => void;
}

export function FolderPickerItem({
  folder,
  path,
  selected,
  name,
  layout,
  disabled = false,
  onSelect,
}: Readonly<FolderPickerItemProps>) {
  const isSubfolder = Boolean(folder.parentId);
  const isGrid = layout === 'grid';
  const FolderSymbol = selected
    ? FolderOpen : isSubfolder
      ? FolderTree : FolderIcon;

  return (
    <label
      title={path}
      className={[
        'group relative min-w-0 cursor-pointer',
        'rounded-md border p-1',
        'transition-colors duration-150',

        'has-focus-visible:outline-2',
        'has-focus-visible:outline-offset-2',
        'has-focus-visible:outline-(--color-focus)',

        selected
          ? 'border-(--color-focus) bg-violet-500/10'
          : [
              'border-(--border-default)',
              'bg-(--surface-bg)',
              'hover:border-(--color-focus)/60',
              'hover:bg-(--surface-hover)',
            ].join(' '),

        disabled ? 'pointer-events-none opacity-50' : '',
        isGrid ? 'flex flex-col gap-1' : 'flex items-center gap-2',
      ].join(' ')}
    >
      <input
        type="radio"
        name={name}
        value={folder.id}
        checked={selected}
        disabled={disabled}
        onChange={() => onSelect(folder.id)}
        className="sr-only"
      />

      {/* Icono y tipo de carpeta */}
      <div className="flex shrink-0 items-center gap-2">
        <span
          className={[
            'grid size-9 shrink-0 place-items-center rounded-lg transition-colors',
            selected
              ? 'bg-violet-500/20 text-violet-500'
              : isSubfolder
                ? 'bg-indigo-500/10 text-indigo-500'
                : 'bg-yellow-500/10 text-amber-500',
          ].join(' ')}
        >
          <FolderSymbol size={20} aria-hidden="true" />
        </span>

        {isGrid && (
          <span className="text-xs text-(--text-secondary)">
            {isSubfolder ? 'Subcarpeta' : 'Carpeta'}
          </span>
        )}
      </div>

      {/* Información */}
      <div className="min-w-0 flex-1 space-y-1 px-1">
        <span className="leading-tight line-clamp-2 wrap-anywhere text-sm font-semibold text-(--text-primary)">
          {folder.name}
        </span>

        <span className="leading-tight line-clamp-2 wrap-anywhere text-xs text-(--text-secondary)">
          {isSubfolder ? path : 'Mi espacio'}
        </span>
      </div>

      {/* Indicador de selección */}
      <span
        aria-hidden="true"
        className={[
          'grid size-5 shrink-0 place-items-center rounded-full border transition-colors',
          isGrid ? 'absolute right-2 top-2' : '',

          selected
            ? 'border-(--color-focus) bg-(--color-focus) text-white'
            : 'border-(--border-strong)',
        ].join(' ')}
      >
        {selected && <Check size={13} strokeWidth={3} />}
      </span>
    </label>
  );
}