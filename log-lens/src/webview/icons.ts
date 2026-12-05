export type IconName =
  | 'search'
  | 'refresh'
  | 'copy'
  | 'mail'
  | 'export'
  | 'camera'
  | 'trash'
  | 'settings'
  | 'chevron-down'
  | 'chevron-right'
  | 'close'
  | 'check'
  | 'alert'
  | 'clock'
  | 'filter'
  | 'external'
  | 'eye';

export const ICONS: Readonly<Record<IconName, readonly string[]>> = {
  search: ['M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z', 'm16 16 5 5'],
  refresh: ['M21 12a9 9 0 1 1-2.64-6.36', 'M21 3v6h-6'],
  copy: ['M9 9h10v10H9z', 'M5 15V5h10'],
  mail: ['M3 6h18v12H3z', 'm3 7 9 6 9-6'],
  export: ['M12 3v12', 'm7 10 5 5 5-5', 'M5 21h14'],
  camera: ['M4 8h3l1.5-2h7L17 8h3v11H4z', 'M12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v6', 'M14 11v6'],
  settings: ['M4 7h7', 'M15 7h5', 'M4 17h3', 'M11 17h9', 'M13 4v6', 'M9 14v6'],
  'chevron-down': ['m6 9 6 6 6-6'],
  'chevron-right': ['m9 6 6 6-6 6'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  check: ['m5 12 4 4L19 6'],
  alert: ['M12 3 2 21h20L12 3Z', 'M12 9v5', 'M12 18h.01'],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 7v5l3 2'],
  filter: ['M3 5h18', 'M6 12h12', 'M10 19h4'],
  external: ['M14 4h6v6', 'M20 4 10 14', 'M9 5H5v14h14v-4'],
  eye: ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
};
