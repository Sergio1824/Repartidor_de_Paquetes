const espacioSvg = 'http://www.w3.org/2000/svg';

function elementoSvg(nombre, atributos, contenido = '') {
  const elemento = document.createElementNS(espacioSvg, nombre);
  for (const [atributo, valor] of Object.entries(atributos)) {
    elemento.setAttribute(atributo, valor);
  }
  elemento.textContent = contenido;
  return elemento;
}

export function crearMapa(svg, paradas, calles) {
  const capaCalles = svg.querySelector('#capa-calles');
  const capaPesos = svg.querySelector('#capa-pesos');
  const capaParadas = svg.querySelector('#capa-paradas');

  // La base clara separa las calles del escenario de las formas del fondo.
  const tramos = calles.map(({ desde, hasta, peso }) => {
    const inicio = paradas[desde];
    const fin = paradas[hasta];
    const posicion = { x1: inicio.x, y1: inicio.y, x2: fin.x, y2: fin.y };
    const base = elementoSvg('line', { ...posicion, class: 'base-calle' });
    const calle = elementoSvg('line', { ...posicion, class: 'calle' });
    const x = (inicio.x + fin.x) / 2;
    const y = (inicio.y + fin.y) / 2;
    const etiqueta = elementoSvg('g', { class: 'peso-calle', transform: `translate(${x} ${y})` });
    etiqueta.append(
      elementoSvg('rect', { x: -20, y: -10, width: 40, height: 20, rx: 6 }),
      elementoSvg('text', { y: 0.5 }, `${peso} km`),
    );
    capaPesos.append(etiqueta);
    return { base, calle, etiqueta };
  });
  capaCalles.append(...tramos.map(({ base }) => base), ...tramos.map(({ calle }) => calle));

  const nodos = paradas.map(({ nombre, x, y, etiquetaAbajo }) => {
    const grupo = elementoSvg('g', { class: 'parada', transform: `translate(${x} ${y})` });
    const distancia = elementoSvg('text', { class: 'distancia-parada', y: etiquetaAbajo ? 44 : -37 });
    grupo.append(
      elementoSvg('circle', { r: 17, class: 'halo-parada' }),
      elementoSvg('circle', { r: 9, class: 'circulo-parada' }),
      elementoSvg('path', { d: 'M0 -11 11 0 0 11 -11 0Z', class: 'rombo-parada' }),
      elementoSvg('circle', { r: 3, class: 'centro-parada' }),
      elementoSvg('text', { class: 'nombre-parada', y: etiquetaAbajo ? 27 : -21 }, nombre),
      distancia,
    );
    capaParadas.append(grupo);
    return { grupo, distancia };
  });

  return function actualizarMapa({ origen, destino, distancias, fijadas, seleccionada, mejora, ruta, callesRuta }) {
    tramos.forEach(({ calle, etiqueta }, indice) => {
      for (const elemento of [calle, etiqueta]) {
        elemento.classList.toggle('es-mejora', indice === mejora?.idCalle);
        elemento.classList.toggle('es-ruta', callesRuta.includes(indice));
      }
    });

    nodos.forEach(({ grupo, distancia }, indice) => {
      grupo.classList.toggle('es-origen', indice === origen);
      grupo.classList.toggle('es-destino', indice === destino);
      grupo.classList.toggle('es-fijada', fijadas.has(indice));
      grupo.classList.toggle('es-seleccionada', indice === seleccionada);
      grupo.classList.toggle('es-mejora', indice === mejora?.hacia);
      grupo.classList.toggle('es-ruta', ruta.includes(indice));
      distancia.textContent = Number.isFinite(distancias[indice]) ? `${distancias[indice]} km` : '';
    });
  };
}
