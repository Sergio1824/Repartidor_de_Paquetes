// Los índices de este arreglo identifican las paradas en las calles.
export const paradas = [
  { nombre: 'Depósito', x: 111, y: 230 },
  { nombre: 'Mercado', x: 260, y: 123 },
  { nombre: 'Parque', x: 267, y: 344, etiquetaAbajo: true },
  { nombre: 'Plaza', x: 438, y: 222 },
  { nombre: 'Escuela', x: 526, y: 97 },
  { nombre: 'Estación', x: 518, y: 348, etiquetaAbajo: true },
  { nombre: 'Hospital', x: 718, y: 218 },
  { nombre: 'Taller', x: 702, y: 362, etiquetaAbajo: true },
];

// Cada calle es bidireccional. Los pesos son distancias en kilómetros.
export const calles = [
  { desde: 0, hasta: 1, peso: 6 },
  { desde: 0, hasta: 2, peso: 2 },
  { desde: 1, hasta: 2, peso: 3 },
  { desde: 1, hasta: 3, peso: 2 },
  { desde: 1, hasta: 4, peso: 6 },
  { desde: 2, hasta: 3, peso: 7 },
  { desde: 2, hasta: 5, peso: 5 },
  { desde: 3, hasta: 4, peso: 3 },
  { desde: 3, hasta: 5, peso: 2 },
  { desde: 3, hasta: 6, peso: 6 },
  { desde: 4, hasta: 6, peso: 4 },
  { desde: 5, hasta: 7, peso: 3 },
  { desde: 7, hasta: 6, peso: 4 },
];

export const origenInicial = 0;
export const destinoInicial = 6;
