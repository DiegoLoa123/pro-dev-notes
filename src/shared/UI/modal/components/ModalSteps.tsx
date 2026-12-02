import { Check } from 'lucide-react';
import type { ModalStepsConfig } from '../types/Modal.types';

export function ModalSteps({
  items,
  current,
  showLabels = true,
}: Readonly<ModalStepsConfig>) {
  return (
    <ol
      aria-label="Progreso de los pasos"
      className="flex items-start overflow-x-auto px-4 py-4"
    >
      {items.map((step, index) => {
        const completed = index < current;
        const active = index === current;
        const isReached = index <= current;
        const isFirst = index === 0;
        const isLast = index === items.length - 1;

        return (
          <li
            key={step.id}
            aria-current={active ? 'step' : undefined}
            className="flex min-w-18 flex-1 flex-col items-center"
          >
            <div className="relative flex w-full items-center justify-center">

              {!isFirst && (
                <span
                  aria-hidden="true"
                  className={[
                    'absolute left-0 right-1/2 h-0.5',
                    isReached ? 'bg-(--color-focus)' : 'bg-(--border-default)',
                  ].join(' ')}
                />
              )}

              {!isLast && (
                <span
                  aria-hidden="true"
                  className={[
                    'absolute left-1/2 right-0 h-0.5',
                    completed ? 'bg-(--color-focus)' : 'bg-(--border-default)',
                  ].join(' ')}
                />
              )}

              <span
                className={[
                  'relative grid size-8 place-items-center',
                  'rounded-full border text-sm font-medium',
                  completed || active
                    ? 'border-(--color-focus) bg-(--btn-1-bg) text-(--btn-1-text)'
                    : 'border-(--border-default) bg-(--surface-bg) text-(--text-muted)',
                ].join(' ')}
              >
                {completed
                  ? <Check size={16} aria-label="Completado" />
                  : index + 1}
              </span>
            </div>

            {showLabels && (
              <span
                className={[
                  'mt-2 px-1 text-center text-xs',
                  active
                    ? 'font-semibold text-(--color-focus)'
                    : 'text-(--text-muted)',
                ].join(' ')}
              >
                {step.label}
              </span>
            )}

            {showLabels && step.description && (
              <span className="mt-0.5 px-1 text-center text-[10px] text-(--text-muted)">
                {step.description}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}