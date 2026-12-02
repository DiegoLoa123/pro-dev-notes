
import type { ReactNode } from 'react';

export type ModalSize =
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | 'full';

export type ModalVariant =
  | 'default'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'media';

export type ModalCloseReason =
  | 'button'
  | 'escape'
  | 'backdrop';

export interface ModalStep {
  id: string;
  label: string;
  description?: string;
}

export interface ModalStepsConfig {
  items: readonly ModalStep[];
  current: number;
  showLabels?: boolean;
}

export interface ModalProgressConfig {
  value?: number;
  label?: string;
  indeterminate?: boolean;
  showPercentage?: boolean;
}

export interface ModalProps {
  // Estado
  open: boolean;
  onClose: (reason: ModalCloseReason) => void;

  // Contenido
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;

  // Apariencia
  modalSize?: ModalSize;
  variant?: ModalVariant;
  className?: string;
  bodyClassName?: string;
  backdropBlur?: boolean;
  mobileFullscreen?: boolean;

  // Visibilidad
  showHeader?: boolean;
  showFooter?: boolean;
  showCloseButton?: boolean;

  // Comportamiento
  dismissible?: boolean;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  lockScroll?: boolean;
  busy?: boolean;
  role?: 'dialog' | 'alertdialog';

  // Accesibilidad
  ariaLabel?: string;

  // Funcionalidades adicionales
  steps?: ModalStepsConfig;
  progress?: ModalProgressConfig;
}
