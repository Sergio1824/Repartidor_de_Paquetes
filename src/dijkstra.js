function indiceValido(indice, cantidadParadas) {
  return Number.isInteger(indice) && indice >= 0 && indice < cantidadParadas;
}

function crearAdyacencias(cantidadParadas, calles) {
  const adyacencias = Array.from({ length: cantidadParadas }, () => []);

  calles.forEach(({ desde, hasta, peso }, idCalle) => {
    if (!indiceValido(desde, cantidadParadas) || !indiceValido(hasta, cantidadParadas)) {
      throw new RangeError('Una calle conecta una parada que no existe.');
    }
    if (!Number.isFinite(peso) || peso < 0) {
      throw new RangeError('Las distancias deben ser finitas y no negativas.');
    }

    adyacencias[desde].push({ vecino: hasta, peso, idCalle });
    adyacencias[hasta].push({ vecino: desde, peso, idCalle });
  });

  return adyacencias;
}

function extraerMenor(pendientes) {
  let parada = -1;
  let distancia = Infinity;

  for (const [candidata, distanciaCandidata] of pendientes) {
    // En un empate se elige el índice menor, igual que en el set de pares de C++.
    if (distanciaCandidata < distancia || (distanciaCandidata === distancia && candidata < parada)) {
      parada = candidata;
      distancia = distanciaCandidata;
    }
  }

  pendientes.delete(parada);
  return { parada, distancia };
}

function reconstruirRuta(origen, destino, predecesores, callesAnteriores) {
  const ruta = [];
  const callesRuta = [];

  if (predecesores[destino] === -1) return { ruta, callesRuta };

  for (let parada = destino; parada !== origen; parada = predecesores[parada]) {
    ruta.push(parada);
    callesRuta.push(callesAnteriores[parada]);
  }
  ruta.push(origen);

  return { ruta: ruta.reverse(), callesRuta: callesRuta.reverse() };
}

export function ejecutarDijkstra(cantidadParadas, calles, origen, destino) {
  if (!Number.isInteger(cantidadParadas) || !indiceValido(origen, cantidadParadas) ||
      !indiceValido(destino, cantidadParadas)) {
    throw new RangeError('El origen y el destino deben ser paradas del mapa.');
  }

  const adyacencias = crearAdyacencias(cantidadParadas, calles);
  const distancias = Array(cantidadParadas).fill(Infinity);
  const predecesores = Array(cantidadParadas).fill(-1);
  const callesAnteriores = Array(cantidadParadas).fill(-1);
  const pasos = [{ tipo: 'inicio', origen }];

  distancias[origen] = 0;
  predecesores[origen] = origen;
  const pendientes = new Map([[origen, 0]]);

  while (pendientes.size > 0) {
    const { parada, distancia } = extraerMenor(pendientes);
    pasos.push({ tipo: 'seleccion', parada, distancia });

    for (const { vecino, peso, idCalle } of adyacencias[parada]) {
      const nuevaDistancia = distancia + peso;
      const distanciaAnterior = distancias[vecino];
      if (nuevaDistancia >= distanciaAnterior) continue;

      distancias[vecino] = nuevaDistancia;
      predecesores[vecino] = parada;
      callesAnteriores[vecino] = idCalle;
      // set reemplaza la distancia pendiente de la parada si ya estaba en el Map.
      pendientes.set(vecino, nuevaDistancia);
      pasos.push({
        tipo: 'mejora', desde: parada, hacia: vecino, idCalle, peso,
        distanciaBase: distancia, anterior: distanciaAnterior, distancia: nuevaDistancia,
      });
    }
  }

  const { ruta, callesRuta } = reconstruirRuta(origen, destino, predecesores, callesAnteriores);
  const distancia = distancias[destino];
  pasos.push({ tipo: 'fin', ruta, callesRuta, distancia });

  return { distancia, ruta, callesRuta, distancias, predecesores, pasos };
}
