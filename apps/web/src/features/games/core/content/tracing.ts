export interface TraceShape {
  label: string;
  titleEs: string;
  titleEn: string;
  points: Array<[number, number]>; // normalized 0..1
}

export const TRACE_LEVELS: TraceShape[] = [
  { label: 'L', titleEs: 'Letra L de Lagartija', titleEn: 'Letter L for Lizard', points: [[0.3, 0.2], [0.3, 0.8], [0.72, 0.8]] },
  { label: 'C', titleEs: 'Letra C de Curileta', titleEn: 'Letter C for Curileta', points: [[0.7, 0.25], [0.45, 0.18], [0.25, 0.35], [0.22, 0.52], [0.26, 0.72], [0.48, 0.82], [0.72, 0.74]] },
  { label: 'O', titleEs: 'Letra O de Oso', titleEn: 'Letter O for Ocean', points: [[0.5, 0.18], [0.72, 0.28], [0.78, 0.5], [0.72, 0.72], [0.5, 0.82], [0.28, 0.72], [0.22, 0.5], [0.28, 0.28], [0.5, 0.18]] },
  { label: 'I', titleEs: 'Letra I de Isla', titleEn: 'Letter I for Island', points: [[0.5, 0.18], [0.5, 0.82]] },
  { label: 'V', titleEs: 'Letra V de Viaje', titleEn: 'Letter V for Voyage', points: [[0.24, 0.2], [0.5, 0.82], [0.76, 0.2]] },
  { label: 'A', titleEs: 'Letra A de Aventura', titleEn: 'Letter A for Adventure', points: [[0.24, 0.82], [0.5, 0.18], [0.76, 0.82]] },
  { label: 'U', titleEs: 'Letra U de Universo', titleEn: 'Letter U for Universe', points: [[0.26, 0.2], [0.26, 0.68], [0.5, 0.82], [0.74, 0.68], [0.74, 0.2]] },
  { label: 'M', titleEs: 'Letra M de Mapa', titleEn: 'Letter M for Map', points: [[0.2, 0.82], [0.24, 0.22], [0.5, 0.55], [0.76, 0.22], [0.8, 0.82]] },
  { label: 'N', titleEs: 'Letra N de Nube', titleEn: 'Letter N for Night', points: [[0.24, 0.82], [0.24, 0.2], [0.76, 0.82], [0.76, 0.2]] },
  { label: 'Z', titleEs: 'Letra Z de Zipi-Bot', titleEn: 'Letter Z for Zipi-Bot', points: [[0.24, 0.22], [0.76, 0.22], [0.24, 0.8], [0.76, 0.8]] },
  { label: 'S', titleEs: 'Letra S de Sol', titleEn: 'Letter S for Sun', points: [[0.7, 0.24], [0.48, 0.18], [0.28, 0.3], [0.36, 0.48], [0.64, 0.55], [0.72, 0.72], [0.5, 0.84], [0.26, 0.76]] },
  { label: 'E', titleEs: 'Letra E de Estrella', titleEn: 'Letter E for Explorer', points: [[0.7, 0.2], [0.3, 0.2], [0.3, 0.5], [0.62, 0.5], [0.3, 0.5], [0.3, 0.8], [0.72, 0.8]] },
  { label: 'P', titleEs: 'Letra P de Pompón', titleEn: 'Letter P for Pompón', points: [[0.3, 0.82], [0.3, 0.2], [0.66, 0.22], [0.72, 0.38], [0.64, 0.52], [0.3, 0.52]] },
  { label: 'D', titleEs: 'Letra D de Desierto', titleEn: 'Letter D for Desert', points: [[0.28, 0.82], [0.28, 0.2], [0.62, 0.24], [0.76, 0.5], [0.62, 0.78], [0.28, 0.82]] },
  { label: 'R', titleEs: 'Letra R de Ruta', titleEn: 'Letter R for Route', points: [[0.3, 0.82], [0.3, 0.2], [0.66, 0.22], [0.72, 0.38], [0.3, 0.52], [0.72, 0.82]] },
  { label: 'B', titleEs: 'Letra B de Bao', titleEn: 'Letter B for Bao', points: [[0.28, 0.82], [0.28, 0.2], [0.64, 0.22], [0.66, 0.42], [0.28, 0.5], [0.7, 0.6], [0.68, 0.8], [0.28, 0.82]] },
  { label: 'G', titleEs: 'Letra G de Gino', titleEn: 'Letter G for Gino', points: [[0.7, 0.26], [0.46, 0.18], [0.24, 0.38], [0.24, 0.66], [0.48, 0.82], [0.74, 0.72], [0.74, 0.52], [0.52, 0.52]] },
  { label: 'J', titleEs: 'Letra J de Joey', titleEn: 'Letter J for Joey', points: [[0.66, 0.2], [0.66, 0.68], [0.48, 0.82], [0.28, 0.72]] },
  { label: 'K', titleEs: 'Letra K de Kiki', titleEn: 'Letter K for Kiki', points: [[0.3, 0.2], [0.3, 0.82], [0.3, 0.5], [0.72, 0.2], [0.3, 0.5], [0.74, 0.82]] },
  { label: 'Q', titleEs: 'Letra Q de Quetzal', titleEn: 'Letter Q for Quetzal', points: [[0.5, 0.18], [0.74, 0.38], [0.74, 0.64], [0.5, 0.8], [0.26, 0.64], [0.26, 0.38], [0.5, 0.18], [0.6, 0.66], [0.8, 0.84]] },
  { label: '1', titleEs: 'Número 1', titleEn: 'Number 1', points: [[0.35, 0.32], [0.52, 0.18], [0.52, 0.82]] },
  { label: '2', titleEs: 'Número 2', titleEn: 'Number 2', points: [[0.28, 0.34], [0.45, 0.18], [0.68, 0.26], [0.68, 0.46], [0.28, 0.82], [0.74, 0.82]] },
  { label: '3', titleEs: 'Número 3', titleEn: 'Number 3', points: [[0.3, 0.24], [0.56, 0.18], [0.7, 0.34], [0.48, 0.48], [0.72, 0.64], [0.56, 0.82], [0.28, 0.76]] },
  { label: '4', titleEs: 'Número 4', titleEn: 'Number 4', points: [[0.64, 0.82], [0.64, 0.2], [0.24, 0.6], [0.78, 0.6]] },
  { label: '5', titleEs: 'Número 5', titleEn: 'Number 5', points: [[0.7, 0.2], [0.3, 0.2], [0.3, 0.48], [0.64, 0.5], [0.7, 0.7], [0.48, 0.82], [0.26, 0.76]] },
  { label: '6', titleEs: 'Número 6', titleEn: 'Number 6', points: [[0.66, 0.22], [0.38, 0.22], [0.24, 0.52], [0.32, 0.78], [0.64, 0.8], [0.72, 0.58], [0.46, 0.48], [0.26, 0.58]] },
  { label: '7', titleEs: 'Número 7', titleEn: 'Number 7', points: [[0.26, 0.2], [0.74, 0.2], [0.4, 0.82]] },
  { label: '9', titleEs: 'Número 9', titleEn: 'Number 9', points: [[0.7, 0.42], [0.5, 0.18], [0.28, 0.32], [0.36, 0.52], [0.7, 0.44], [0.68, 0.74], [0.4, 0.82]] },
  { label: 'W', titleEs: 'Desafío W de Vuelo', titleEn: 'Challenge W', points: [[0.14, 0.2], [0.32, 0.82], [0.5, 0.34], [0.68, 0.82], [0.86, 0.2]] },
  { label: '8', titleEs: 'Desafío Final 8', titleEn: 'Final Challenge 8', points: [[0.5, 0.18], [0.7, 0.3], [0.5, 0.48], [0.28, 0.66], [0.5, 0.82], [0.72, 0.66], [0.5, 0.48], [0.3, 0.3], [0.5, 0.18]] },
];
