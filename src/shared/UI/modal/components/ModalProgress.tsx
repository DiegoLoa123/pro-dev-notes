import type { ModalProgressConfig } from '../types/Modal.types';

export function ModalProgress({
  value,
  label = 'Procesando...',
  indeterminate = false,
  showPercentage = true,
}: Readonly<ModalProgressConfig>) {
  const isIndeterminate = indeterminate || value === undefined;
  const percentage = Number.isFinite(value)
    ? Math.min(100, Math.max(0, value ?? 0)) : 0;

  return (
    <div className="space-y-2 px-4 py-3">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-(--text-secondary)">
          {label}
        </span>

        {!isIndeterminate && showPercentage && (
          <span className="font-medium tabular-nums">
            {Math.round(percentage)}%
          </span>
        )}
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isIndeterminate ? undefined : percentage}
        className="h-2 overflow-hidden rounded-full bg-(--border-default)"
      >
        {isIndeterminate ?
          <div className="h-full w-full rounded-full bg-(--color-focus)/50 motion-safe:animate-pulse"/>
          :
          <div
            style={{ width: `${percentage}%` }}
            className="h-full rounded-full bg-(--color-focus) motion-safe:transition-[width] duration-300 ease-out"
          />
        }
      </div>
    </div>
  );
}