import { ejecutarDijkstra } from './dijkstra.js';
import { inicializarReparto } from './reparto.js';
import { calles, destinoInicial, origenInicial, paradas } from './escenario.js';
import { crearMapa } from './mapa.js';

const consulta = document.querySelector('#consulta');
const selectorOrigen = document.querySelector('#origen');
const selectorDestino = document.querySelector('#destino');
const botonReproducir = document.querySelector('#reproducir');
const botonAvanzar = document.querySelector('#avanzar');
const botonReiniciar = document.querySelector('#reiniciar');
const iconoReproduccion = document.querySelector('#icono-reproduccion');
const textoReproduccion = document.querySelector('#texto-reproduccion');
const contador = document.querySelector('#contador-pasos');
const progreso = document.querySelector('#progreso');
const tituloPaso = document.querySelector('#titulo-paso');
const descripcionPaso = document.querySelector('#descripcion-paso');
const distanciaFinal = document.querySelector('#distancia-final');
const rutaFinal = document.querySelector('#ruta-final');
const cuerpoTabla = document.querySelector('#filas-distancias');
const actualizarMapa = crearMapa(document.querySelector('#mapa'), paradas, calles);

const filas = paradas.map(({ nombre }, indice) => {
  selectorOrigen.add(new Option(nombre, indice));
  selectorDestino.add(new Option(nombre, indice));

  const fila = cuerpoTabla.insertRow();
  const nombreParada = document.createElement('th');
  nombreParada.scope = 'row';
  nombreParada.textContent = nombre;
  fila.append(nombreParada);

  const distancia = fila.insertCell();
  const predecesor = fila.insertCell();
  const estado = document.createElement('span');
  estado.className = 'estado-parada';
  fila.insertCell().append(estado);
  return { nombreParada, distancia, predecesor, estado };
});

selectorOrigen.value = origenInicial;
selectorDestino.value = destinoInicial;
document.querySelector('#datos-mapa').textContent = `${paradas.length} paradas · ${calles.length} calles`;

let pasos = [];
let indicePaso = -1;
let temporizador = null;
let vista;

function crearVistaInicial() {
  return {
    origen: Number(selectorOrigen.value),
    destino: Number(selectorDestino.value),
    distancias: Array(paradas.length).fill(Infinity),
    predecesores: Array(paradas.length).fill(-1),
    fijadas: new Set(),
    seleccionada: null,
    mejora: null,
    ruta: [],
    callesRuta: [],
  };
}

function nombreDe(indice) {
  return paradas[indice].nombre;
}

function formatearDistancia(distancia) {
  return Number.isFinite(distancia) ? `${distancia} km` : '∞';
}

function mostrarPaso(titulo, descripcion) {
  tituloPaso.textContent = titulo;
  descripcionPaso.textContent = descripcion;
}

function actualizarControles() {
  const hayConsulta = pasos.length > 0;
  const termino = hayConsulta && indicePaso === pasos.length - 1;
  const reproduciendo = temporizador !== null;
  const total = Math.max(1, pasos.length - 1);

  progreso.max = total;
  progreso.value = Math.max(0, indicePaso);
  contador.textContent = hayConsulta ? `Paso ${indicePaso} de ${total}` : 'Sin iniciar';
  botonReproducir.disabled = !hayConsulta;
  botonAvanzar.disabled = !hayConsulta || termino;
  botonReiniciar.disabled = !hayConsulta;
  iconoReproduccion.setAttribute('href', reproduciendo ? '#icono-pausar' : '#icono-reproducir');
  textoReproduccion.textContent = reproduciendo ? 'Pausar' : termino ? 'Repetir' : 'Reproducir';
}

function dibujarVista() {
  actualizarMapa(vista);
  filas.forEach(({ nombreParada, distancia, predecesor, estado }, indice) => {
    const valor = vista.distancias[indice];
    const anterior = vista.predecesores[indice];
    const seleccionada = indice === vista.seleccionada;
    const mejorada = indice === vista.mejora?.hacia;
    const fijada = vista.fijadas.has(indice);

    distancia.textContent = indicePaso >= 0 ? formatearDistancia(valor) : '—';
    predecesor.textContent = anterior < 0 || anterior === indice ? '—' : nombreDe(anterior);
    nombreParada.parentElement.classList.toggle('fila-activa', seleccionada || mejorada);
    estado.dataset.estado = seleccionada ? 'seleccion' : mejorada ? 'mejora' : fijada ? 'fijada' : '';

    if (indicePaso < 0) estado.textContent = 'Sin consulta';
    else if (seleccionada) estado.textContent = 'Seleccionada';
    else if (mejorada) estado.textContent = 'Mejorada';
    else if (fijada) estado.textContent = 'Fijada';
    else if (Number.isFinite(valor)) estado.textContent = 'Pendiente';
    else estado.textContent = indicePaso === pasos.length - 1 ? 'Inalcanzable' : 'Sin alcanzar';
  });
  actualizarControles();
}

function aplicarPaso() {
  const paso = pasos[indicePaso];
  vista.mejora = null;

  // Cada cuadro aplica un evento emitido por Dijkstra al estado visible.
  switch (paso.tipo) {
    case 'inicio':
      vista.distancias[paso.origen] = 0;
      vista.predecesores[paso.origen] = paso.origen;
      mostrarPaso('Distancias inicializadas', `${nombreDe(paso.origen)} empieza en 0 km. Las demás paradas empiezan en ∞.`);
      break;
    case 'seleccion':
      vista.seleccionada = paso.parada;
      vista.fijadas.add(paso.parada);
      mostrarPaso(`Selección de ${nombreDe(paso.parada)}`, `Tiene la menor distancia pendiente, ${formatearDistancia(paso.distancia)}. Su distancia queda fijada.`);
      break;
    case 'mejora':
      vista.mejora = paso;
      vista.distancias[paso.hacia] = paso.distancia;
      vista.predecesores[paso.hacia] = paso.desde;
      mostrarPaso(`Mejora en ${nombreDe(paso.hacia)}`, `Desde ${nombreDe(paso.desde)}, ${paso.distanciaBase} km + ${paso.peso} km = ${formatearDistancia(paso.distancia)}. Antes tenía ${formatearDistancia(paso.anterior)}.`);
      break;
    case 'fin':
      vista.seleccionada = null;
      vista.ruta = paso.ruta;
      vista.callesRuta = paso.callesRuta;
      if (paso.ruta.length === 1) {
        mostrarPaso('Ruta final en el mapa', 'El origen y el destino coinciden. La distancia mínima es 0 km.');
      } else if (paso.ruta.length) {
        mostrarPaso('Ruta final en el mapa', `Distancia mínima de ${formatearDistancia(paso.distancia)}. La ruta une ${nombreDe(vista.origen)} y ${nombreDe(vista.destino)}.`);
      } else {
        mostrarPaso('Destino inalcanzable', 'No existe una ruta entre las paradas elegidas.');
      }
      break;
  }

  dibujarVista();
}

function pausar() {
  if (temporizador !== null) window.clearInterval(temporizador);
  temporizador = null;
}

function avanzar() {
  indicePaso += 1;
  if (indicePaso === pasos.length - 1) pausar();
  aplicarPaso();
}

function reiniciar() {
  pausar();
  vista = crearVistaInicial();
  indicePaso = 0;
  aplicarPaso();
}

function mostrarResultado(resultado) {
  if (!resultado) {
    distanciaFinal.textContent = '—';
    distanciaFinal.setAttribute('aria-label', 'Distancia mínima pendiente');
    rutaFinal.textContent = 'Calcula una ruta para ver su distancia mínima.';
    return;
  }

  const hayRuta = resultado.ruta.length > 0;
  distanciaFinal.textContent = hayRuta ? formatearDistancia(resultado.distancia) : 'Sin ruta';
  distanciaFinal.setAttribute('aria-label', hayRuta ? `Distancia mínima de ${distanciaFinal.textContent}` : 'Destino inalcanzable');
  rutaFinal.textContent = hayRuta ? resultado.ruta.map(nombreDe).join(' → ') : 'No hay conexión entre las paradas elegidas.';
}

function limpiarConsulta() {
  pausar();
  pasos = [];
  indicePaso = -1;
  vista = crearVistaInicial();
  mostrarResultado(null);
  mostrarPaso('Espera una consulta', 'Calcula una ruta para ver las decisiones del algoritmo.');
  dibujarVista();
}

consulta.addEventListener('change', limpiarConsulta);
consulta.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const resultado = ejecutarDijkstra(paradas.length, calles, Number(selectorOrigen.value), Number(selectorDestino.value));
  pasos = resultado.pasos;
  mostrarResultado(resultado);
  reiniciar();
});

botonReproducir.addEventListener('click', () => {
  if (temporizador !== null) {
    pausar();
    actualizarControles();
    return;
  }

  if (indicePaso === pasos.length - 1) reiniciar();
  temporizador = window.setInterval(avanzar, 850);
  avanzar();
});

botonAvanzar.addEventListener('click', () => {
  pausar();
  avanzar();
});

botonReiniciar.addEventListener('click', reiniciar);
limpiarConsulta();
inicializarReparto(paradas);
