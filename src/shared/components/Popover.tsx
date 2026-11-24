import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';

interface PopoverProps {
  /** Ancho estimado del panel, usado para decidir hacia qué lado se abre. */
  panelWidth?: number;
  panelClassName?: string;
  trigger: (state: { open: boolean; toggle: (event: MouseEvent<HTMLElement>) => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
}

/** Panel flotante simple: se cierra con Escape o al hacer click fuera. */
export function Popover({
  panelWidth = 200,
  panelClassName = '',
  trigger,
  children,
}: Readonly<PopoverProps>) {
  const [open, setOpen] = useState(false);
  const [alignEnd, setAlignEnd] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const toggle = (event: MouseEvent<HTMLElement>) => {
    if (!open) {
      const { left } = event.currentTarget.getBoundingClientRect();
      setAlignEnd(left + panelWidth > window.innerWidth - 8);
    }
    setOpen((value) => !value);
  };

  return (
    <div ref={rootRef} className="relative">
      {trigger({ open, toggle })}

      {open && (
        <div
          style={{ minWidth: panelWidth }}
          className={[
            'absolute top-full z-30 mt-1 max-w-[calc(100vw-1rem)] rounded-lg border border-(--border-default) bg-(--surface-bg) p-1 text-(--text-primary) shadow-xl',
            alignEnd ? 'right-0' : 'left-0',
            panelClassName,
          ].join(' ')}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
