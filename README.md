# Simulador de reparto de paquetes

Proyecto final de Algorítmica II. Esta entrega implementa la búsqueda de caminos mínimos con Dijkstra en un mapa de 8 paradas y 13 calles bidireccionales. La aplicación usa HTML, CSS, JavaScript puro y SVG.

## Ejecutar

Desde la raíz del repositorio, inicia un servidor local con Python 3. La aplicación usa módulos de JavaScript del navegador y no requiere instalar paquetes.

```bash
python -m http.server 8000 --bind 127.0.0.1
```

En Windows también puedes usar `py` en lugar de `python`. Abre [el simulador en el navegador](http://127.0.0.1:8000/). Usa `Ctrl+C` en la terminal para detener el servidor.

## Comprobar Dijkstra

1. Elige **Depósito** como origen y **Hospital** como destino. Pulsa **Calcular ruta**. En «Resultado de la ruta» debe aparecer **13 km** y el recorrido **Depósito → Parque → Mercado → Plaza → Hospital**.
2. Pulsa **Siguiente paso** para ver cómo se selecciona **Depósito** con distancia **0 km**. Sigue hasta el paso **5 de 19**. Desde **Parque**, la distancia provisional a **Mercado** mejora de **6 km** a **5 km** (`2 + 3`). El mapa resalta la calle con un trazo discontinuo y la tabla registra a **Parque** como predecesor de **Mercado**.
3. Pulsa **Reproducir** y luego **Pausar**. El mapa y el contador quedan en el paso actual. Reanuda o avanza manualmente hasta que aparezcan en verde los cuatro tramos de la ruta final. También puedes reiniciar o repetir la animación con los controles de reproducción.
4. Elige la misma parada como origen y destino. El resultado debe ser **0 km** y el recorrido debe contener esa única parada.

## Organización del código

| Archivo | Responsabilidad |
| --- | --- |
| [`index.html`](index.html) y [`styles.css`](styles.css) | Estructura, controles, leyenda y estilos de la interfaz. |
| [`src/escenario.js`](src/escenario.js) | Paradas, coordenadas y calles con sus distancias en kilómetros. Los índices de las paradas identifican los nodos del grafo. |
| [`src/dijkstra.js`](src/dijkstra.js) | Listas de adyacencia, cálculo de distancias, predecesores, reconstrucción de la ruta y registro de pasos. Se puede ejecutar sin el navegador. |
| [`src/app.js`](src/app.js) | Consulta, reproducción de los pasos, tabla de distancias y resultado. |
| [`src/mapa.js`](src/mapa.js) y [`assets/mapa-base.svg`](assets/mapa-base.svg) | Dibujo de calles y paradas según el paso actual, sobre un fondo de ciudad esquemático. |

## Adaptación del código de clase

La sección 1 de `RUBRICA PROYECTO FINAL.pdf` guía la implementación del algoritmo, los controles de consulta y la animación de su ejecución. La complejidad se documenta para preparar la defensa de la sección 2.

En `Clase08-Dijkstra (2).cpp`, cada calle se carga en ambos sentidos. La distancia al origen comienza en cero y las demás comienzan en infinito. Cada iteración extrae la parada con menor distancia pendiente, y una relajación solo actualiza la distancia y el predecesor si encuentra un valor estrictamente menor. La versión web conserva esos pasos, el desempate por índice y la exploración hasta agotar los pendientes.

- Se usa `Infinity` en JavaScript en lugar de `INT_MAX`. El `Map` de pendientes guarda una distancia por parada. Actualizar una clave sustituye el par anterior, y extraer el mínimo recorre el `Map`. Esto mantiene simple la implementación para un mapa pequeño.
- La consulta recibe origen y destino. Se reconstruye la ruta desde el destino siguiendo los predecesores hasta el origen y se invierte el orden. Cada predecesor conserva también el identificador de la calle recorrida, útil si dos calles unen las mismas paradas. Para un destino inalcanzable se devuelve una ruta vacía y distancia `Infinity`.
- El algoritmo registra la inicialización, todas las selecciones, las mejoras exitosas y el cierre. La interfaz reproduce ese registro en orden. El resultado textual aparece al calcular la consulta y el mapa resalta el recorrido cuando la reproducción llega al paso final.

## Complejidad de Dijkstra

Con `V` paradas y `E` calles, la versión JavaScript tarda **O(V² + E)** en el peor caso, tomando las operaciones por clave del `Map` como de tiempo constante amortizado. Se extrae hasta `V` veces el mínimo y cada extracción puede revisar hasta `V` pendientes. Las listas de adyacencia permiten revisar cada calle dos veces en total, una por sentido. Reconstruir la ruta cuesta **O(V)**. El espacio total es **O(V + E)**, incluidas las listas de adyacencia y la traza, que registra `O(V)` selecciones y `O(E)` mejoras como máximo.

En el código de clase, el `set` ordenado mantiene el mínimo al inicio y permite borrar o insertar pares en tiempo logarítmico. Esa versión tarda **O((V + E) log V)** en un grafo con al menos dos paradas.

## Traspaso de los dos algoritmos pendientes

Define primero un itinerario de entregas con un orden explícito, identificadores de paradas y pesos enteros no negativos en kilogramos. Las consultas por peso y capacidad deben compartir ese itinerario. Mantén las distancias en kilómetros en el grafo de Dijkstra y usa el orden del itinerario para las operaciones de reparto.

- **Fenwick Tree.** Crea un módulo independiente, por ejemplo `src/fenwick.js`. Usa `fenwick_tree (1).cpp` como referencia para construir el árbol, manejar índices internos desde 1 y consultar rangos inclusivos con la diferencia de dos prefijos. Completa la actualización pendiente en el ejemplo de clase propagando la diferencia `pesoNuevo - pesoAnterior` a los índices afectados. En la interfaz agrega una consulta entre dos posiciones del itinerario y un control para actualizar el peso de un pedido.
- **Búsqueda binaria en la respuesta.** Crea un módulo independiente, por ejemplo `src/capacidad.js`. Conserva la búsqueda del primer valor factible de `BusquedaBinaria (5).cpp`. Busca desde el mayor peso de una parada hasta la suma de los pesos. Para evaluar una capacidad, recorre el itinerario en orden y empieza un viaje nuevo cuando el siguiente peso no quepa en el actual. La capacidad es factible si alcanza para terminar en hasta tres viajes. Usa los pesos vigentes después de cada actualización y muestra la capacidad mínima en la interfaz.

Ambos módulos pueden devolver su resultado y una lista de pasos, siguiendo la separación entre algoritmo y visualización de Dijkstra.
