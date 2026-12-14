function validarPesos(pesos) {
  if (!Array.isArray(pesos)) throw new TypeError('Los pesos deben ser una lista.');
  if (pesos.some((peso) => !Number.isSafeInteger(peso) || peso < 0)) {
    throw new RangeError('Todos los pesos deben ser enteros no negativos.');
  }
  if (!Number.isSafeInteger(pesos.reduce((suma, peso) => suma + peso, 0))) {
    throw new RangeError('La suma de los pesos excede el rango entero seguro.');
  }
}

function evaluarCapacidad(pesos, capacidad) {
  let viajes = pesos.length === 0 ? 0 : 1;
  let carga = 0;
  for (const peso of pesos) {
    if (carga + peso > capacidad) {
      viajes += 1;
      carga = peso;
    } else {
      carga += peso;
    }
  }
  return viajes;
}

export function calcularCapacidad(pesos, maxViajes = 3) {
  validarPesos(pesos);
  if (!Number.isInteger(maxViajes) || maxViajes < 1) {
    throw new RangeError('La cantidad máxima de viajes debe ser un entero positivo.');
  }
  if (pesos.length === 0) return { capacidad: null, viajes: 0, maxViajes, pasos: [] };

  let bajo = pesos.reduce((mayor, peso) => Math.max(mayor, peso), 0);
  let alto = pesos.reduce((suma, peso) => suma + peso, 0);
  const pasos = [];
  while (bajo < alto) {
    const medio = Math.floor((bajo + alto) / 2);
    const viajes = evaluarCapacidad(pesos, medio);
    const factible = viajes <= maxViajes;
    pasos.push({ bajo, alto, medio, viajes, factible, siguienteBajo: factible ? bajo : medio + 1, siguienteAlto: factible ? medio : alto });
    if (factible) alto = medio;
    else bajo = medio + 1;
  }
  const viajes = evaluarCapacidad(pesos, bajo);
  pasos.push({ tipo: 'resultado', capacidad: bajo, viajes, maxViajes });
  return { capacidad: bajo, viajes, maxViajes, pasos };
}
