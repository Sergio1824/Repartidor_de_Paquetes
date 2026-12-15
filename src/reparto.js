import { calcularCapacidad } from './capacidad.js';
import { crearFenwick } from './fenwick.js';

const PAQUETES_INICIALES = [4, 7, 2, 9, 5, 3, 8, 6].map((peso, indice) => ({
  id: `P-${String(indice + 1).padStart(2, '0')}`,
  parada: (indice + 1) % 8,
  peso,
}));
const MAX_VIAJES = 3;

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
  const tituloFenwickPaso = document.querySelector('#titulo-fenwick-paso');
  const descripcionFenwickPaso = document.querySelector('#descripcion-fenwick-paso');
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
    grafico: document.querySelector('#grafico-capacidad'),
    escala: document.querySelector('#escala-capacidad'),
    inicioEscala: document.querySelector('#inicio-escala-capacidad'),
    finEscala: document.querySelector('#fin-escala-capacidad'),
  };
  let paquetes = PAQUETES_INICIALES.map((paquete) => ({ ...paquete }));
  let siguienteId = paquetes.length + 1;
  let fenwick = crearFenwick(paquetes.map(({ peso }) => peso));
  let bajoInicial = 0;
  let altoInicial = 0;

  paradas.forEach(({ nombre }, indice) => selectorParada.add(new Option(nombre, indice)));

  const reproductorFenwick = crearReproductor('fenwick', (paso, indice) => {
    const valores = fenwick.obtenerCeldas();
    // El paso inicial muestra las sumas anteriores a todos los cambios.
    for (const cambio of paso.cambios?.slice(indice) ?? []) {
      valores[cambio.indice - 1] = cambio.anterior;
    }
    [...celdasArbol.children].forEach((celda, posicion) => {
      celda.classList.toggle('celda-activa', paso.indiceActivo === posicion + 1);
      const peso = `${valores[posicion]} kg`;
      const valorCelda = celda.querySelector('strong');
      if (valorCelda.textContent !== peso) valorCelda.textContent = peso;
    });
    tituloFenwickPaso.textContent = paso.titulo;
    descripcionFenwickPaso.textContent = paso.descripcion;
  });

  const reproductorCapacidad = crearReproductor('capacidad', (paso) => {
    const bajo = paso.bajo ?? paso.capacidad;
    const medio = paso.medio ?? paso.capacidad;
    const alto = paso.alto ?? paso.capacidad;
    const amplitud = altoInicial - bajoInicial;
    const porcentaje = (valor) => amplitud === 0 ? '50%' : `${(valor - bajoInicial) / amplitud * 100}%`;
    capacidadUI.grafico.style.setProperty('--extremo-inferior', porcentaje(bajo));
    capacidadUI.grafico.style.setProperty('--marca-prueba', porcentaje(medio));
    capacidadUI.grafico.style.setProperty('--extremo-superior', porcentaje(alto));
    capacidadUI.bajo.textContent = bajo;
    capacidadUI.medio.textContent = medio;
    capacidadUI.alto.textContent = alto;
    capacidadUI.viajes.textContent = `${paso.viajes} / ${MAX_VIAJES}`;
    if (paso.tipo === 'resultado') {
      capacidadUI.titulo.textContent = 'Capacidad mínima encontrada';
      capacidadUI.descripcion.textContent = `${paso.capacidad} kg alcanza para completar el itinerario en ${paso.viajes} viaje${paso.viajes === 1 ? '' : 's'}.`;
      return;
    }
    capacidadUI.titulo.textContent = `Prueba con ${paso.medio} kg`;
    capacidadUI.descripcion.textContent = paso.factible
      ? `Se completa en ${paso.viajes} viajes. Es factible; se reduce el límite superior a ${paso.siguienteAlto} kg.`
      : `Se necesitan ${paso.viajes} viajes. No es factible; se eleva el límite inferior a ${paso.siguienteBajo} kg.`;
  });

  function mostrarCeldas() {
    const valores = fenwick.obtenerCeldas();
    celdasArbol.replaceChildren(...valores.map((valor, indice) => {
      const posicion = indice + 1;
      const inicio = posicion - (posicion & -posicion) + 1;
      const celda = document.createElement('li');
      celda.className = 'celda-arbol';
      celda.dataset.indice = posicion;
      const indiceTexto = document.createElement('span');
      indiceTexto.textContent = `Árbol[${posicion}]`;
      const rangoTexto = document.createElement('span');
      rangoTexto.textContent = inicio === posicion ? `Posición ${posicion}` : `Posiciones ${inicio}–${posicion}`;
      const valorTexto = document.createElement('strong');
      valorTexto.textContent = `${valor} kg`;
      celda.append(indiceTexto, rangoTexto, valorTexto);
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
      capacidadUI.grafico.hidden = true;
      for (const elemento of [capacidadUI.bajo, capacidadUI.medio, capacidadUI.alto, capacidadUI.viajes]) elemento.textContent = '—';
      capacidadUI.titulo.textContent = 'Esperando paquetes';
      capacidadUI.descripcion.textContent = 'La búsqueda se actualiza cada vez que cambia el itinerario.';
      reproductorCapacidad.cargar([]);
      return;
    }
    const resultado = calcularCapacidad(paquetes.map(({ peso }) => peso), MAX_VIAJES);
    const primerPaso = resultado.pasos[0];
    bajoInicial = primerPaso.bajo ?? resultado.capacidad;
    altoInicial = primerPaso.alto ?? resultado.capacidad;
    capacidadUI.inicioEscala.textContent = `${bajoInicial} kg`;
    capacidadUI.finEscala.textContent = `${altoInicial} kg`;
    capacidadUI.escala.hidden = bajoInicial === altoInicial;
    resultadoCapacidad.textContent = `Capacidad mínima: ${resultado.capacidad} kg · ${resultado.viajes} viaje${resultado.viajes === 1 ? '' : 's'} de hasta ${MAX_VIAJES}.`;
    reproductorCapacidad.cargar(resultado.pasos);
    capacidadUI.grafico.hidden = false;
  }

  function cambiarLista(mensaje) {
    reproductorFenwick.pausar();
    fenwick = crearFenwick(paquetes.map(({ peso }) => peso));
    dibujarPaquetes();
    cargarCapacidad();
    resultadoRango.textContent = 'Selecciona un rango para consultar su peso.';
    mensajePaquetes.textContent = mensaje;
    reproductorFenwick.cargar([{ titulo: 'Árbol Fenwick reconstruido', descripcion: `Se reconstruyó el árbol para ${paquetes.length} paquete${paquetes.length === 1 ? '' : 's'}.` }]);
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
    const campoPeso = formulario.querySelector('input');
    const pesoNuevo = Number(campoPeso.value);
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
    campoPeso.value = String(pesoNuevo);
    const pasos = [{
      titulo: `Actualizar ${id}`,
      descripcion: `El peso cambia de ${cambio.pesoAnterior} a ${pesoNuevo} kg. Avanza para ver cómo se propaga la diferencia de ${cambio.diferencia >= 0 ? '+' : ''}${cambio.diferencia} kg.`,
      cambios: cambio.pasos,
    }];
    cambio.pasos.forEach((paso) => pasos.push({
      titulo: `Actualizar Árbol[${paso.indice}]`,
      descripcion: `${paso.anterior} kg ${cambio.diferencia >= 0 ? '+' : '−'} ${Math.abs(cambio.diferencia)} kg = ${paso.valor} kg.`,
      indiceActivo: paso.indice,
      cambios: cambio.pasos,
    }));
    pasos.push({ titulo: 'Actualización terminada', descripcion: `El árbol refleja el nuevo peso de ${id}.` });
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
      reproductorFenwick.cargar([{ titulo: 'Rango no válido', descripcion: 'El extremo inicial no puede superar el extremo final.' }]);
      return;
    }
    const resultado = fenwick.consultarRango(desde, hasta);
    resultadoRango.textContent = `Peso total de las posiciones ${desde} a ${hasta}: ${resultado.suma} kg.`;
    const pasos = [{ titulo: `Consultar ${desde}–${hasta}`, descripcion: 'Una suma de rango inclusiva se calcula como prefijo(hasta) − prefijo(desde − 1).' }];
    resultado.pasos.forEach((paso) => pasos.push({
      titulo: `Leer Árbol[${paso.indice}]`,
      descripcion: `Prefijo ${paso.lado} en ${paso.posicion}: se suma ${paso.valor} kg; acumulado de ese prefijo: ${paso.acumulado} kg.`,
      indiceActivo: paso.indice,
    }));
    pasos.push({ titulo: `Resultado: ${resultado.suma} kg`, descripcion: `Prefijo(${hasta}) − prefijo(${desde - 1}) = ${resultado.suma} kg.` });
    reproductorFenwick.cargar(pasos);
  });

  dibujarPaquetes();
  cargarCapacidad();
}
