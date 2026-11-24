import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, } from 'react';
import { createPortal } from 'react-dom';

export type DropdownAction = {
  id: string;
  label: string;
  onSelect: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  variant?: 'default' | 'danger';
};

export type DropdownItem = DropdownAction | { id: string; type: 'separator' };

interface ActionDropdownProps {
  items: DropdownItem[];
  label: string;
  title?: string;
  className?: string;
}

const MOBILE_QUERY = '(max-width: 639px)';
const MENU_WIDTH = 224;
const BTN_WIDTH = 36;
const GAP = 4;

/**
 * Menú contextual reutilizable.
 * - Escritorio: popover anclado al botón, sin recortes por overflow del sidebar.
 * - Móvil (<640px): hoja inferior (bottom sheet) con fondo oscurecido.
 * - Sin dependencias adicionales; usa los tokens CSS de Pro Dev Notes.
 */
export function ActionDropdown({
  items,
  label,
  title,
  className = '',
}: Readonly<ActionDropdownProps>) {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useLayoutEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  // El portal permite que el menú sobresalga de paneles con overflow.
  useLayoutEffect(() => {
    if (!open || isMobile) return;

    const updatePosition = () => {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger || !menu) return;

      const rect = trigger.getBoundingClientRect();
      const menuHeight = menu.getBoundingClientRect().height;
      const left = Math.max(
        GAP,
        Math.min(rect.right - BTN_WIDTH, window.innerWidth - MENU_WIDTH - GAP),
      );
      const below = rect.bottom + GAP;
      const top = below + menuHeight <= window.innerHeight - GAP
        ? below
        : Math.max(GAP, rect.top - menuHeight - GAP);

      setPosition({ top, left });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [open, isMobile, items]);

  useEffect(() => {
    if (!open) return;

    const focusFrame = window.requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    });

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onScroll = (event: Event) => {
      if (isMobile || menuRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, isMobile]);

  useEffect(() => {
    if (!open || !isMobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open, isMobile]);

  const close = (restoreFocus = false) => {
    setOpen(false);
    setPosition(null);
    if (restoreFocus) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }

    if (event.key === 'Tab') {
      if (!isMobile) {
        close();
        return;
      }
      const focusable = Array.from(
        menuRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [],
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
      return;
    }

    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const buttons = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [],
    );
    if (!buttons.length) return;

    event.preventDefault();
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = 0;
    if (event.key === 'End') next = buttons.length - 1;
    if (event.key === 'ArrowDown') next = (index + 1) % buttons.length;
    if (event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
    buttons[next]?.focus();
  };

  const menuList = (
    <div
      id={menuId}
      ref={menuRef}
      role="menu"
      aria-label={label}
      onKeyDown={onMenuKeyDown}
      style={isMobile ? undefined : {
        top: position?.top ?? 0,
        left: position?.left ?? 0,
        visibility: position ? 'visible' : 'hidden',
      }}
      className={[
        'z-60 overflow-y-auto border border-(--border-default)',
        'bg-(--surface-bg) text-(--text-primary)',
        'shadow-[0_12px_32px_rgba(0,0,0,0.20)]',
        isMobile
          ? 'fixed inset-x-0 bottom-0 max-h-[85dvh] rounded-t-2xl p-3 pb-[max(12px,env(safe-area-inset-bottom))]'
          : 'fixed w-56 max-h-[calc(100dvh-16px)] rounded-md p-1.5',
      ].join(' ')}
    >
      {isMobile && (
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-(--border-default) px-2 pb-3">
          <span className="min-w-0 truncate text-sm font-semibold">{title ?? label}</span>
          <button
            type="button"
            onClick={() => close(true)}
            aria-label="Cerrar menú"
            className="rounded-md px-3 py-1.5 text-(--text-secondary) hover:bg-(--surface-hover)"
          >
            Cerrar
          </button>
        </div>
      )}

      {items.map((item) => {
        if ('type' in item && item.type === 'separator') {
          return <div key={item.id} role="separator" className="my-1 border-t border-(--border-default)" />;
        }

        const action = item as DropdownAction;
        return (
          <button
            key={action.id}
            type="button"
            role="menuitem"
            disabled={action.disabled}
            style={action.variant === 'danger' ? { color: 'var(--color-danger, #DC2626)' } : undefined}
            onClick={() => {
              close(true);
              action.onSelect();
            }}
            className={[
              'flex w-full items-center gap-3 rounded-md px-3 text-left text-sm',
              'transition-colors disabled:cursor-not-allowed disabled:opacity-50',
              isMobile ? 'min-h-12 py-3' : 'min-h-9 py-2',
              action.variant === 'danger'
                ? 'hover:bg-(--surface-hover)'
                : 'text-(--text-primary) hover:bg-(--surface-hover)',
            ].join(' ')}
          >
            {action.icon && <span aria-hidden="true" className="w-5 shrink-0 text-center">{action.icon}</span>}
            <span className="min-w-0 flex-1">{action.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(event) => {
          event.stopPropagation();
          setPosition(null);
          setOpen((previous) => !previous);
        }}
        className={[
          'flex size-7 shrink-0 items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover)',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)',
          className,
        ].join(' ')}
      >
        <span aria-hidden="true" className="text-xl leading-none">⋯</span>
      </button>

      {open && typeof document !== 'undefined' && createPortal(
        <>
          {isMobile && (
            <div
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-black/50"
              onClick={() => close(true)}
            />
          )}
          {menuList}
        </>,
        document.body,
      )}
    </>
  );
}
