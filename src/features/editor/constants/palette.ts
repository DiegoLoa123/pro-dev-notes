export interface PaletteColor {
  value: string;
  label: string;
}

// Tonos de contraste medio: se leen bien sobre fondo claro y oscuro.
export const TEXT_COLORS: PaletteColor[] = [
  { value: '#ef4444', label: 'Rojo' },
  { value: '#f97316', label: 'Naranja' },
  { value: '#eab308', label: 'Amarillo' },
  { value: '#22c55e', label: 'Verde' },
  { value: '#14b8a6', label: 'Turquesa' },
  { value: '#3b82f6', label: 'Azul' },
  { value: '#8b5cf6', label: 'Violeta' },
  { value: '#ec4899', label: 'Rosa' },
  { value: '#94a3b8', label: 'Gris' },
];

// Los dos primeros se conservan: ya existen en notas guardadas.
export const HIGHLIGHT_COLORS: PaletteColor[] = [
  { value: '#ffbb00', label: 'Ámbar' },
  { value: '#36e04c', label: 'Verde' },
  { value: '#7dd3fc', label: 'Celeste' },
  { value: '#f9a8d4', label: 'Rosa' },
  { value: '#c4b5fd', label: 'Lavanda' },
  { value: '#fde68a', label: 'Crema' },
];
