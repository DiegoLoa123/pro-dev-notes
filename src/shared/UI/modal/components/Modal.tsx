import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Info, CircleCheck, TriangleAlert, CircleAlert } from 'lucide-react';

import type { ModalProps, ModalSize, ModalVariant, ModalCloseReason } from '../types/Modal.types';
import { ModalSteps } from './ModalSteps';
import { ModalProgress } from './ModalProgress';
import { acquireScrollLock } from '../../../utils/scrollLock';

const MODAL_SIZES: Record<ModalSize, string> = {
  xs: 'lg:max-w-xs',
  sm: 'lg:max-w-sm',
  md: 'lg:max-w-lg',
  lg: 'lg:max-w-2xl',
  xl: 'lg:max-w-4xl',
  '2xl': 'lg:max-w-6xl',
  full: 'sm:w-[96vw] sm:max-w-none',
};

const VARIANT_STYLES: Record<ModalVariant, string> = {
  default: 'text-(--text-primary)',
  info: 'text-blue-500',
  success: 'text-green-600',
  warning: 'text-amber-500',
  danger: 'text-red-500',
  media: 'text-(--text-primary)',
};

const VARIANT_ICONS = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
};

export function Modal({
  open,
  onClose,

  title,
  description,
  icon,
  children,
  footer,

  modalSize = 'md',
  variant = 'default',
  className = '',
  bodyClassName = '',
  backdropBlur = true,
  mobileFullscreen = false,

  showHeader = true,
  showFooter = true,
  showCloseButton = true,

  dismissible = true,
  closeOnEscape = true,
  closeOnBackdrop = true,
  lockScroll = true,
  busy = false,
  role = 'dialog',

  ariaLabel,
  steps,
  progress,
}: Readonly<ModalProps>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerRef = useRef(false);

  const titleId = useId();
  const descriptionId = useId();

  const canDismiss = dismissible && !busy;

  const hasTextHeader = title || description || icon || (variant !== 'default' && variant !== 'media')
  const hasHeader = showHeader && Boolean(hasTextHeader);
  const VariantIcon =
    variant !== 'default' && variant !== 'media'
      ? VARIANT_ICONS[variant] : null;

  // Sincronizar React con el dialog nativo.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }

    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  // Bloqueo de scroll compatible con múltiples modales.
  useEffect(() => {
    if (!open || !lockScroll) return;

    return acquireScrollLock();
  }, [open, lockScroll]);

  const requestClose = (reason: ModalCloseReason) => {
    if (!canDismiss) return;

    onClose(reason);
  };

  // Evita errores si se utiliza SSR en el futuro.
  if (typeof document === 'undefined') return null;
  const portalRoot = document.getElementById('modal-root') ?? document.body;

  return createPortal(
    <dialog
      ref={dialogRef}
      role={role}
      aria-modal="true"
      aria-busy={busy || undefined}
      aria-label={
        hasHeader && title
          ? undefined : ariaLabel ?? 'Ventana de diálogo'
      }

      aria-labelledby={ hasHeader && title ? titleId : undefined }
      aria-describedby={ hasHeader && description ? descriptionId : undefined }

      onCancel={(event) => {
        event.preventDefault();
        if (closeOnEscape) {requestClose('escape')}
      }}

      onPointerDown={(event) => {
        backdropPointerRef.current =
          event.target === event.currentTarget;
      }}

      onClick={(event) => {
        const isBackdrop =
          event.target === event.currentTarget &&
          backdropPointerRef.current;

        backdropPointerRef.current = false;

        if (isBackdrop && closeOnBackdrop) {
          requestClose('backdrop');
        }
      }}

      className={[
        'fixed inset-0 m-auto rounded-md min-w-0 overflow-hidden border-0 p-0 bg-(--surface-bg) text-(--text-primary)',

        // Backdrop
        'backdrop:bg-black/45',
        backdropBlur ? 'backdrop:backdrop-blur-sm' : '',

        // Mobile
        mobileFullscreen
          ? 'h-dvh w-full max-w-none max-h-none'
          : 'max-w-[96dvw] w-[96vw]',

        // Tablet
        'sm:max-h-[90dvh] sm:max-w-[90dvw] sm:w-[90vw] sm:shadow-2xl',

        // Desktop
        MODAL_SIZES[modalSize],
        className,
      ].join(' ')}
    >
      <div className={[
        'relative flex min-h-0 min-w-0 flex-col py-2 sm:py-3 space-y-1 sm:space-y-1.5 md:space-y-2',
        mobileFullscreen ? 'h-dvh sm:max-h-[90dvh]' : 'max-h-[90dvh]'
      ].join(' ')}>
        {/* HEADER */}
        {hasHeader && (
          <header className="flex shrink-0 items-center gap-3 border-b border-(--border-default) px-2 sm:px-3 md:px-4">
            {(icon || VariantIcon) && (
              <span className={[
                'grid size-10 shrink-0 place-items-center rounded-lg bg-(--surface-hover)',
                VARIANT_STYLES[variant],
              ].join(' ')}>
                {icon ?? (
                  VariantIcon &&
                  <VariantIcon size={22} aria-hidden="true" />
                )}
              </span>
            )}

            <div className="min-w-0 flex-1">
              {title && (
                <h2
                  id={titleId}
                  className="wrap-break-word text-lg font-semibold"
                >
                  {title}
                </h2>
              )}

              {description && (
                <div
                  id={descriptionId}
                  className="text-sm text-(--text-secondary)"
                >
                  {description}
                </div>
              )}
            </div>

            {showCloseButton && canDismiss && (
              <button
                type="button"
                title="Cerrar"
                aria-label="Cerrar modal"
                onClick={() => requestClose('button')}
                className={[
                  "translate-x-1 -translate-y-1 grid p-1 shrink-0 place-items-center rounded-md text-(--text-secondary)",
                  "bg-(--surface-hover) hover:bg-(--btn-2-hover) focus-visible:bg-(--btn-2-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)"
                ].join(' ')}
              >
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </header>
        )}

        {/* CIERRE SIN HEADER */}
        {!hasHeader && showCloseButton && canDismiss && (
          <button
            type="button"
            aria-label="Cerrar modal"
            onClick={() => requestClose('button')}
            className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-white"
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}

        {/* STEPS */}
        {steps && steps.items.length > 0 && (
          <div className="shrink-0 border-b border-(--border-default)">
            <ModalSteps {...steps} />
          </div>
        )}

        {/* PROGRESS */}
        {progress && (
          <div className="shrink-0">
            <ModalProgress {...progress} />
          </div>
        )}

        {/* BODY */}
        <div
          className={[
            'min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain',
            variant === 'media' ? 'p-0' : 'px-2 sm:px-3 md:px-4',
            bodyClassName,
          ].join(' ')}
        >
          {children}
        </div>

        {/* FOOTER */}
        {showFooter && footer && (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-(--border-default) px-2 sm:px-3 md:px-4">
            {footer}
          </footer>
        )}

      </div>
    </dialog>,
    portalRoot,
  );
}