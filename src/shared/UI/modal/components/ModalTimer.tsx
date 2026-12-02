import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';

interface ModalTimerProps {
  // Timestamp en milisegundos.
  targetTime: number;

  mode?: 'countdown' | 'stopwatch';
  running?: boolean;
  onFinish?: () => void;
}

function getSeconds(
  targetTime: number,
  mode: 'countdown' | 'stopwatch',
): number {
  const now = Date.now();
  const timeRemaining =
    mode === 'countdown'
      ? Math.ceil((targetTime - now) / 1000)
      : Math.floor((now - targetTime) / 1000);

  return Math.max(0, timeRemaining);
}

export function ModalTimer({
  targetTime,
  mode = 'countdown',
  running = true,
  onFinish,
}: Readonly<ModalTimerProps>) {
  const [seconds, setSeconds] = useState(() => getSeconds(targetTime, mode));
  const onFinishRef = useRef(onFinish);
  const finishedRef = useRef(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    finishedRef.current = false;
  }, [targetTime, mode]);

  useEffect(() => {
    if (!running) return;

    const tick = () => {
      const value = getSeconds(targetTime, mode);
      setSeconds(value);

      if (
        mode === 'countdown' &&
        value === 0 &&
        !finishedRef.current
      ) {
        finishedRef.current = true;
        onFinishRef.current?.();
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [targetTime, mode, running]);

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  const formatted = [
    hours,
    minutes,
    remaining,
  ].map(value =>
    String(value).padStart(2, '0')
  ).join(':');

  return (
    <div className="flex flex-col items-center gap-2 py-4">
      <Clock
        size={24}
        className="text-(--color-focus)"
        aria-hidden="true"
      />

      <span
        role="timer"
        className="font-mono text-4xl font-semibold tabular-nums text-(--text-primary)"
      >
        {formatted}
      </span>

      <span className="text-sm text-(--text-muted)">
        {mode === 'countdown'
          ? 'Tiempo restante'
          : 'Tiempo transcurrido'}
      </span>
    </div>
  );
}