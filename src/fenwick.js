function validarPeso(peso) {
  if (!Number.isSafeInteger(peso) || peso < 0) {
    throw new RangeError('El peso debe ser un entero no negativo en kilogramos.');
  }
}

function validarIndice(indice, cantidad) {
  if (!Number.isInteger(indice) || indice < 1 || indice > cantidad) {
    throw new RangeError(`La posición debe estar entre 1 y ${cantidad}.`);
  }
}

export function crearFenwick(pesosIniciales) {
  if (!Array.isArray(pesosIniciales)) throw new TypeError('Los pesos deben ser una lista.');
  pesosIniciales.forEach(validarPeso);

  const pesos = [...pesosIniciales];
  const arbol = Array(pesos.length + 1).fill(0);
  pesos.forEach((peso, indice) => {
    for (let interno = indice + 1; interno < arbol.length; interno += interno & -interno) {
      arbol[interno] += peso;
    }
  });

  function prefijo(posicion) {
    if (!Number.isInteger(posicion) || posicion < 0 || posicion > pesos.length) {
      throw new RangeError('El prefijo debe estar entre 0 y la cantidad de paquetes.');
    }
    let suma = 0;
    const pasos = [];
    for (let interno = posicion; interno > 0; interno -= interno & -interno) {
      suma += arbol[interno];
      pasos.push({ indice: interno, valor: arbol[interno], acumulado: suma });
    }
    return { suma, pasos };
  }

  return {
    get cantidad() { return pesos.length; },
    obtenerPesos() { return [...pesos]; },
    obtenerCeldas() { return arbol.slice(1); },
    consultarRango(desde, hasta) {
      validarIndice(desde, pesos.length);
      validarIndice(hasta, pesos.length);
      if (desde > hasta) throw new RangeError('La posición inicial no puede superar la final.');
      const izquierda = prefijo(desde - 1);
      const derecha = prefijo(hasta);
      const pasos = [
        ...izquierda.pasos.map((paso) => ({ ...paso, tipo: 'prefijo', lado: 'izquierdo', posicion: desde - 1 })),
        ...derecha.pasos.map((paso) => ({ ...paso, tipo: 'prefijo', lado: 'derecho', posicion: hasta })),
      ];
      return { suma: derecha.suma - izquierda.suma, desde, hasta, pasos };
    },
    actualizar(posicion, pesoNuevo) {
      validarIndice(posicion, pesos.length);
      validarPeso(pesoNuevo);
      const pesoAnterior = pesos[posicion - 1];
      const diferencia = pesoNuevo - pesoAnterior;
      const pasos = [];
      pesos[posicion - 1] = pesoNuevo;
      for (let interno = posicion; interno < arbol.length; interno += interno & -interno) {
        const anterior = arbol[interno];
        arbol[interno] += diferencia;
        pasos.push({ indice: interno, anterior, diferencia, valor: arbol[interno] });
      }
      return { posicion, pesoAnterior, pesoNuevo, diferencia, pasos };
    },
  };
}
