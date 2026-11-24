import { useCallback, useEffect, useRef } from 'react';

/**
 * Devuelve una función estable que siempre entrega el último valor.
 * Útil para callbacks de librerías imperativas que se crean una sola vez (p. ej. TipTap).
 */
export function useLatest<T>(value: T): () => T {
  const ref = useRef(value);

  useEffect(() => {
    ref.current = value;
  });

  return useCallback(() => ref.current, []);
}
