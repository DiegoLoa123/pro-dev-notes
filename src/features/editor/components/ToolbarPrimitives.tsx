import type { LucideIcon } from 'lucide-react';
import type { MouseEvent } from 'react';

const BASE =
  'grid size-9 shrink-0 place-items-center rounded-md text-(--text-secondary) sm:size-8 ' +
  'hover:bg-(--surface-hover) hover:text-(--text-primary) ' +
  'aria-pressed:bg-(--btn-1-bg) aria-pressed:text-(--btn-1-text) aria-pressed:hover:bg-(--btn-1-hover) ' +
  'disabled:pointer-events-none disabled:opacity-40 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--color-focus)';

interface ToolbarButtonProps {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function ToolbarButton({
  icon: Icon, label, shortcut, active = false, disabled = false, onClick,
}: Readonly<ToolbarButtonProps>) {
  return (
    <button
      type="button"
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Evita que el botón le quite el foco/selección al editor.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={BASE}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}

interface ToolbarMenuTriggerProps {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  open: boolean;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  /** Muestra una franja con el color vigente bajo el ícono. */
  indicatorColor?: string;
}

export function ToolbarMenuTrigger({
  icon: Icon, label, active = false, open, onClick, indicatorColor,
}: Readonly<ToolbarMenuTriggerProps>) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`${BASE} relative`}
    >
      <Icon size={18} aria-hidden="true" />
      {indicatorColor && (
        <span
          aria-hidden="true"
          style={{ backgroundColor: indicatorColor }}
          className="absolute bottom-1 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full"
        />
      )}
    </button>
  );
}

interface ToolbarMenuItemProps {
  icon?: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function ToolbarMenuItem({
  icon: Icon, label, active = false, disabled = false, onClick,
}: Readonly<ToolbarMenuItemProps>) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={[
        'flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm sm:py-1.5',
        'disabled:pointer-events-none disabled:opacity-40',
        active
          ? 'bg-(--item-selected-bg) text-(--item-selected-text)'
          : 'hover:bg-(--surface-hover)',
      ].join(' ')}
    >
      {Icon && <Icon size={16} aria-hidden="true" className="shrink-0" />}
      <span className="truncate">{label}</span>
    </button>
  );
}

export function ToolbarSeparator() {
  return <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-(--border-default) sm:block" />;
}
