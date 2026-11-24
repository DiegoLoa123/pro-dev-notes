import { Check, CircleAlert, Clock, LoaderCircle, Pencil } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface SaveStatusProps {
  saveError: string | null;
  isSaving: boolean;
  waitingForContent: boolean;
  isDirty: boolean;
}

interface StatusView {
  icon: LucideIcon;
  label: string;
  className: string;
  spin?: boolean;
}

function resolveStatus({ saveError, isSaving, waitingForContent, isDirty }: SaveStatusProps): StatusView {
  if (saveError) {
    return { icon: CircleAlert, label: 'Error al guardar', className: 'text-(--danger-text)' };
  }
  if (isSaving) {
    return { icon: LoaderCircle, label: 'Guardando…', className: 'text-(--text-muted)', spin: true };
  }
  if (waitingForContent) {
    return { icon: Clock, label: 'Escribe para crear la nota', className: 'text-(--text-muted)' };
  }
  if (isDirty) {
    return { icon: Pencil, label: 'Cambios pendientes', className: 'text-(--warning-text)' };
  }
  return { icon: Check, label: 'Guardado', className: 'text-(--success-text)' };
}

export function SaveStatus(props: Readonly<SaveStatusProps>) {
  const { icon: Icon, label, className, spin } = resolveStatus(props);

  return (
    <p
      role="status"
      title={props.saveError ?? undefined}
      className={`inline-flex min-w-0 items-center gap-1.5 text-xs font-medium ${className}`}
    >
      <Icon size={14} aria-hidden="true" className={`shrink-0 ${spin ? 'animate-spin' : ''}`} />
      <span className="truncate">{label}</span>
    </p>
  );
}
