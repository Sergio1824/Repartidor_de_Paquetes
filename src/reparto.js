import { calcularCapacidad } from './capacidad.js';
import { crearFenwick } from './fenwick.js';

const PAQUETES_INICIALES = [4, 7, 2, 9, 5, 3, 8, 6].map((peso, indice) => ({
  id: `P-${String(indice + 1).padStart(2, '0')}`,
  parada: (indice + 1) % 8,
  peso,
}));

function crearReproductor(prefijo, aplicarPaso) {
  const progreso = document.querySelector(`#progreso-${prefijo}`);
  const contador = document.querySelector(`#contador-${prefijo}`);
  const reproducir = document.querySelector(`#reproducir-${prefijo}`);
  const avanzar = document.querySelector(`#avanzar-${prefijo}`);
  const reiniciar = document.querySelector(`#reiniciar-${prefijo}`);
  const textoReproducir = reproducir.querySelector('.texto-control');
  let pasos = [];
  let indice = -1;
  let temporizador = null;

  function pausar() {
    if (temporizador !== null) window.clearInterval(temporizador);
    temporizador = null;
  }

  function refrescarControles() {
    const tienePasos = pasos.length > 0;
    const termino = tienePasos && indice === pasos.length - 1;
    progreso.max = Math.max(1, pasos.length - 1);
    progreso.value = Math.max(0, indice);
    contador.textContent = tienePasos ? `Paso ${indice + 1} de ${pasos.length}` : 'Sin iniciar';
    reproducir.disabled = !tienePasos;
    avanzar.disabled = !tienePasos || termino;
    reiniciar.disabled = !tienePasos;
    textoReproducir.textContent = temporizador !== null ? 'Pausar' : termino ? 'Repetir' : 'Reproducir';
  }

  function mostrarActual() {
    aplicarPaso(pasos[indice], indice, pasos.length);
    refrescarControles();
  }

  function siguiente() {
    if (indice >= pasos.length - 1) {
      pausar();
      refrescarControles();
      return;
    }
    indice += 1;
    mostrarActual();
    if (indice === pasos.length - 1) pausar();
    refrescarControles();
  }

  function cargar(nuevosPasos) {
    pausar();
    pasos = nuevosPasos;
    indice = pasos.length ? 0 : -1;
    if (indice >= 0) mostrarActual();
    else refrescarControles();
  }

  reproducir.addEventListener('click', () => {
    if (temporizador !== null) {
      pausar();
      refrescarControles();
      return;
    }
    if (indice === pasos.length - 1) indice = -1;
    temporizador = window.setInterval(siguiente, 850);
    siguiente();
  });
  avanzar.addEventListener('click', () => { pausar(); siguiente(); });
  reiniciar.addEventListener('click', () => {
    pausar();
    indice = pasos.length ? 0 : -1;
    if (indice >= 0) mostrarActual();
    else refrescarControles();
  });

  return { cargar, pausar };
}

export function inicializarReparto(paradas) {
  const selectorParada = document.querySelector('#parada-paquete');
  const filasPaquetes = document.querySelector('#filas-paquetes');
  const formularioPaquete = document.querySelector('#form-paquete');
  const formularioRango = document.querySelector('#form-rango');
  const selectorInicio = document.querySelector('#rango-inicio');
  const selectorFin = document.querySelector('#rango-fin');
  const celdasArbol = document.querySelector('#arbol-fenwick');
  const resultadoRango = document.querySelector('#resultado-rango');
  const resultadoCapacidad = document.querySelector('#resultado-capacidad');
  const mensajePaquetes = document.querySelector('#mensaje-paquetes');
  const capacidadUI = {
    bajo: document.querySelector('#limite-inferior'),
    medio: document.querySelector('#punto-medio'),
    alto: document.querySelector('#limite-superior'),
    viajes: document.querySelector('#viajes-prueba'),
    titulo: document.querySelector('#titulo-capacidad-paso'),
    descripcion: document.querySelector('#descripcion-capacidad-paso'),
  };
  let paquetes = PAQUETES_INICIALES.map((paquete) => ({ ...paquete }));
  let siguienteId = paquetes.length + 1;
  let fenwick = crearFenwick(paquetes.map(({ peso }) => peso));
  const indicesActivos = new Set();

  paradas.forEach(({ nombre }, indice) => selectorParada.add(new Option(nombre, indice)));

  const reproductorFenwick = crearReproductor('fenwick', (paso, indice, total) => {
    indicesActivos.clear();
    (paso.indices ?? []).forEach((valor) => indicesActivos.add(valor));
    [...celdasArbol.children].forEach((celda, posicion) => {
      celda.classList.toggle('celda-activa', indicesActivos.has(posicion + 1));
    });
    document.querySelector('#titulo-fenwick-paso').textContent = paso.titulo;
    document.querySelector('#descripcion-fenwick-paso').textContent = paso.descripcion;
  });

  const reproductorCapacidad = crearReproductor('capacidad', (paso) => {
    if (paso.tipo === 'resultado') {
      capacidadUI.bajo.textContent = paso.capacidad;
      capacidadUI.medio.textContent = paso.capacidad;
      capacidadUI.alto.textContent = paso.capacidad;
      capacidadUI.viajes.textContent = `${paso.viajes} / ${paso.maxViajes}`;
      capacidadUI.titulo.textContent = 'Capacidad mínima encontrada';
      capacidadUI.descripcion.textContent = `${paso.capacidad} kg alcanza para completar el itinerario en ${paso.viajes} viaje${paso.viajes === 1 ? '' : 's'}.`;
      return;
    }
    capacidadUI.bajo.textContent = paso.bajo;
    capacidadUI.medio.textContent = paso.medio;
    capacidadUI.alto.textContent = paso.alto;
    capacidadUI.viajes.textContent = `${paso.viajes} / ${3}`;
    capacidadUI.titulo.textContent = `Prueba con ${paso.medio} kg`;
    capacidadUI.descripcion.textContent = paso.factible
      ? `Se completa en ${paso.viajes} viajes. Es factible; se reduce el límite superior a ${paso.siguienteAlto} kg.`
      : `Se necesitan ${paso.viajes} viajes. No es factible; se eleva el límite inferior a ${paso.siguienteBajo} kg.`;
  });

  function mostrarCeldas() {
    const valores = fenwick.obtenerCeldas();
    celdasArbol.replaceChildren(...valores.map((valor, indice) => {
      const celda = document.createElement('div');
      celda.className = 'celda-arbol';
      celda.dataset.indice = indice + 1;
      const indiceTexto = document.createElement('span');
      indiceTexto.textContent = `Árbol[${indice + 1}]`;
      const valorTexto = document.createElement('strong');
      valorTexto.textContent = `${valor} kg`;
      celda.append(indiceTexto, valorTexto);
      return celda;
    }));
  }

  function actualizarSelectores() {
    for (const selector of [selectorInicio, selectorFin]) {
      const valorAnterior = Number(selector.value);
      selector.replaceChildren(...paquetes.map((paquete, indice) => new Option(`${indice + 1} · ${paquete.id}`, indice + 1)));
      if (paquetes.length) selector.value = String(Math.min(valorAnterior || 1, paquetes.length));
      selector.disabled = paquetes.length === 0;
    }
    formularioRango.querySelector('button').disabled = paquetes.length === 0;
  }

  function crearCelda(texto, etiqueta = 'td') {
    const celda = document.createElement(etiqueta);
    celda.textContent = texto;
    return celda;
  }

  function dibujarPaquetes() {
    const filas = paquetes.map((paquete, indice) => {
      const fila = document.createElement('tr');
      fila.append(
        crearCelda(String(indice + 1)),
        crearCelda(paquete.id, 'th'),
        crearCelda(paradas[paquete.parada].nombre),
      );
      const celdaPeso = document.createElement('td');
      const formularioPeso = document.createElement('form');
      formularioPeso.className = 'form-peso';
      formularioPeso.dataset.id = paquete.id;
      const campoPeso = document.createElement('input');
      campoPeso.type = 'number';
      campoPeso.min = '0';
      campoPeso.step = '1';
      campoPeso.required = true;
      campoPeso.value = String(paquete.peso);
      campoPeso.setAttribute('aria-label', `Nuevo peso de ${paquete.id} en kilogramos`);
      const guardar = document.createElement('button');
      guardar.className = 'boton boton-secundario';
      guardar.type = 'submit';
      guardar.textContent = 'Actualizar';
      formularioPeso.append(campoPeso, guardar);
      celdaPeso.append(formularioPeso);
      fila.append(celdaPeso);
      const acciones = document.createElement('td');
      const eliminar = document.createElement('button');
      eliminar.className = 'boton boton-eliminar';
      eliminar.type = 'button';
      eliminar.dataset.eliminar = paquete.id;
      eliminar.textContent = 'Eliminar';
      eliminar.setAttribute('aria-label', `Eliminar paquete ${paquete.id}`);
      acciones.append(eliminar);
      fila.append(acciones);
      return fila;
    });
    if (!paquetes.length) {
      const filaVacia = document.createElement('tr');
      const celdaVacia = document.createElement('td');
      celdaVacia.colSpan = 5;
      celdaVacia.textContent = 'No hay paquetes en el itinerario. Agrega uno para comenzar.';
      filaVacia.append(celdaVacia);
      filas.push(filaVacia);
    }
    filasPaquetes.replaceChildren(...filas);
    actualizarSelectores();
    mostrarCeldas();
  }

  function cargarCapacidad() {
    reproductorCapacidad.pausar();
    if (!paquetes.length) {
      resultadoCapacidad.textContent = 'Agrega paquetes para calcular la capacidad.';
      for (const elemento of [capacidadUI.bajo, capacidadUI.medio, capacidadUI.alto, capacidadUI.viajes]) elemento.textContent = '—';
      capacidadUI.titulo.textContent = 'Esperando paquetes';
      capacidadUI.descripcion.textContent = 'La búsqueda se actualiza cada vez que cambia el itinerario.';
      reproductorCapacidad.cargar([]);
      return;
    }
    const resultado = calcularCapacidad(paquetes.map(({ peso }) => peso), 3);
    resultadoCapacidad.textContent = `Capacidad mínima: ${resultado.capacidad} kg · ${resultado.viajes} viaje${resultado.viajes === 1 ? '' : 's'} de hasta 3.`;
    reproductorCapacidad.cargar(resultado.pasos);
  }

  function cambiarLista(mensaje) {
    reproductorFenwick.pausar();
    fenwick = crearFenwick(paquetes.map(({ peso }) => peso));
    dibujarPaquetes();
    cargarCapacidad();
    resultadoRango.textContent = 'Selecciona un rango para consultar su peso.';
    mensajePaquetes.textContent = mensaje;
    reproductorFenwick.cargar([{ titulo: 'Árbol Fenwick reconstruido', descripcion: `Se reconstruyó el árbol para ${paquetes.length} paquete${paquetes.length === 1 ? '' : 's'}.`, indices: [] }]);
  }

  function sumaSeguraConCambio(posicion, pesoNuevo) {
    const sumaAnterior = paquetes.reduce((suma, paquete) => suma + paquete.peso, 0);
    const pesoAnterior = posicion === null ? 0 : paquetes[posicion].peso;
    return Number.isSafeInteger(sumaAnterior - pesoAnterior + pesoNuevo);
  }

  formularioPaquete.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const peso = Number(document.querySelector('#peso-paquete').value);
    if (!Number.isSafeInteger(peso) || peso < 0) {
      mensajePaquetes.textContent = 'Ingresa un peso entero no negativo.';
      return;
    }
    if (!sumaSeguraConCambio(null, peso)) {
      mensajePaquetes.textContent = 'La suma de los pesos excede el rango entero seguro.';
      return;
    }
    paquetes.push({ id: `P-${String(siguienteId++).padStart(2, '0')}`, parada: Number(selectorParada.value), peso });
    formularioPaquete.reset();
    document.querySelector('#peso-paquete').value = '5';
    cambiarLista('Paquete agregado al final del itinerario.');
  });

  filasPaquetes.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-eliminar]');
    if (!boton) return;
    paquetes = paquetes.filter(({ id }) => id !== boton.dataset.eliminar);
    cambiarLista(`Se eliminó ${boton.dataset.eliminar}; el orden de los demás paquetes se conserva.`);
  });

  filasPaquetes.addEventListener('submit', (evento) => {
    if (!evento.target.matches('.form-peso')) return;
    evento.preventDefault();
    const formulario = evento.target;
    const id = formulario.dataset.id;
    const pesoNuevo = Number(formulario.querySelector('input').value);
    if (!Number.isSafeInteger(pesoNuevo) || pesoNuevo < 0) {
      mensajePaquetes.textContent = 'Ingresa un peso entero no negativo.';
      return;
    }
    const posicion = paquetes.findIndex((paquete) => paquete.id === id) + 1;
    if (!sumaSeguraConCambio(posicion - 1, pesoNuevo)) {
      mensajePaquetes.textContent = 'La suma de los pesos excede el rango entero seguro.';
      return;
    }
    const cambio = fenwick.actualizar(posicion, pesoNuevo);
    paquetes[posicion - 1].peso = pesoNuevo;
    const pasos = [{ titulo: `Actualizar ${id}`, descripcion: `Peso anterior: ${cambio.pesoAnterior} kg. Peso nuevo: ${pesoNuevo} kg. Se propaga la diferencia ${cambio.diferencia >= 0 ? '+' : ''}${cambio.diferencia} kg.`, indices: [] }];
    cambio.pasos.forEach((paso) => pasos.push({
      titulo: `Actualizar Árbol[${paso.indice}]`,
      descripcion: `${paso.anterior} kg ${cambio.diferencia >= 0 ? '+' : '−'} ${Math.abs(cambio.diferencia)} kg = ${paso.valor} kg.`,
      indices: [paso.indice],
    }));
    pasos.push({ titulo: 'Actualización terminada', descripcion: `El árbol refleja el nuevo peso de ${id}.`, indices: [] });
    dibujarPaquetes();
    mostrarCeldas();
    resultadoRango.textContent = `${id} actualizado: ${cambio.pesoAnterior} kg → ${pesoNuevo} kg.`;
    mensajePaquetes.textContent = 'La capacidad mínima se recalculó con el peso actualizado.';
    reproductorFenwick.cargar(pasos);
    cargarCapacidad();
  });

  formularioRango.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const desde = Number(selectorInicio.value);
    const hasta = Number(selectorFin.value);
    if (desde > hasta) {
      resultadoRango.textContent = 'La posición inicial debe ser menor o igual que la posición final.';
      reproductorFenwick.cargar([{ titulo: 'Rango no válido', descripcion: 'El extremo inicial no puede superar el extremo final.', indices: [] }]);
      return;
    }
    const resultado = fenwick.consultarRango(desde, hasta);
    resultadoRango.textContent = `Peso total de las posiciones ${desde} a ${hasta}: ${resultado.suma} kg.`;
    const pasos = [{ titulo: `Consultar ${desde}–${hasta}`, descripcion: 'Una suma de rango inclusiva se calcula como prefijo(hasta) − prefijo(desde − 1).', indices: [] }];
    resultado.pasos.forEach((paso) => pasos.push({
      titulo: `Leer Árbol[${paso.indice}]`,
      descripcion: `Prefijo ${paso.lado} en ${paso.posicion}: se suma ${paso.valor} kg; acumulado de ese prefijo: ${paso.acumulado} kg.`,
      indices: [paso.indice],
    }));
    pasos.push({ titulo: `Resultado: ${resultado.suma} kg`, descripcion: `Prefijo(${hasta}) − prefijo(${desde - 1}) = ${resultado.suma} kg.`, indices: [] });
    reproductorFenwick.cargar(pasos);
  });

  dibujarPaquetes();
  cargarCapacidad();
}
