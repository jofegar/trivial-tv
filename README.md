# Trivial TV — Edición salón (v4.7)

Juego independiente de cultura general, inspirado en los tres modos de la edición de consola de 2009, incluida la versión de Wii, con diseño y preguntas propios. Diseñado para navegador de Smart TV Samsung (Tizen), ordenador y móvil. No necesita servidor de aplicación, API de pago, instalación ni conexión a un servicio de preguntas durante la partida. La narración neuronal se sirve como MP3 desde el alojamiento estático (HTTP/S). No es una aplicación oficial de Trivial Pursuit.

## Jugar

Abre la URL de GitHub Pages en el navegador de la TV. Para desarrollo local, sirve la carpeta con `python -m http.server 8765`; abrir `index.html` directamente puede impedir que el navegador cargue las grabaciones. Usa ↑ ↓ ← → para pasar entre botones y OK/Enter para seleccionar. También acepta ratón, táctil y teclado. La compatibilidad concreta depende de la versión del navegador Tizen; las pruebas automatizadas se han realizado en Chromium de escritorio simulando 1080p y móvil; la prueba en la TV física queda pendiente.

* 1–6 jugadores locales. Nombres personalizables y guardados para partidas futuras, con teclado virtual pensado para el mando.
* Clásico: tablero circular de 73 casillas y seis radios conectados al centro, rutas válidas según el dado, casillas de repetir tirada, seis quesitos y reto central con categoría escogida por los rivales.
* Amigos y apuestas: ficha común, pronósticos, oportunidad de responder si falla otro jugador, puntos por categoría, duelos, seis eventos especiales, conquista y robo de quesitos y final por vidas. Las decisiones se adaptan a un único mando. No hay dinero ni compras.
* Despeja el tablero: juego individual, casillas consumibles, multiplicadores, quesitos, reto final y dos clasificaciones de récords, por puntuación y por tiempo.
* Preguntas con mapas originales derivados de Natural Earth y fichas visuales de química, siempre con cuatro opciones. Las preguntas numéricas y visuales usan opciones discretas, en lugar de los controles analógicos de la consola.
* Perfiles locales persistentes, partidas guardadas, preferencias, historial y estadísticas por jugador. Los datos no se envían a ningún servidor: se guardan en el navegador (si permite almacenamiento local).
* Tablero panorámico original nocturno en perspectiva SVG, fichas sonrientes, casillas redondeadas tridimensionales y destinos elevados que destacan al seleccionarlos, marcador y vista cercana. Dado animado, previsualización de rutas y desplazamiento casilla a casilla con encuadre automático de la ficha y de la ruta hasta 2,8×, cámara fija mientras avanza la ficha y pausa al llegar. Las capas estáticas y móviles son independientes para reducir el trabajo de la TV. La vista cercana está activa por defecto; el botón inferior derecho aleja a tablero completo y vuelve a acercar, incluso durante el movimiento; pulsa derecha desde los controles de turno. «Movimiento: reducido» elimina el deslizamiento y conserva cada salto de casilla con su sonido. El movimiento se puede saltar o reanudar después de cerrar la partida.
* Celebraciones originales por cada quesito, con mascota, seis animaciones y fanfarrias temáticas, más toque sonoro de los botones. Marcadores oscuros con avatares de carita, ✓ para quesitos ganados, guion para pendientes y contador de seis.
* Grabación real de dados sobre madera (CC0, [créditos y licencia](audio/effects/source/README.md)), boing humorístico sincronizado con cada casilla, aciertos y errores, con interruptor persistente independiente. 40 pistas instrumentales originales (la selección variada anterior, aventura anime, cine deportivo, fantasía, ciencia ficción oscura, lúgubre y épica), con selección múltiple de estilos, ciclo aleatorio persistente sin repeticiones hasta agotarlo, alternancia de estilos, un solo reproductor, control de música independiente y botón para pasar de pista (más de 45 minutos por ciclo). La voz neuronal reproduce al 84 % de velocidad conservando el tono; opciones de respuesta en letra grande y alto contraste.
* Narración automática en español de la pregunta y las cuatro opciones en el orden que realmente aparecen. Botón de repetición y controles independientes de música y voz. La música original baja de volumen mientras habla el narrador; el temporizador se pausa durante la lectura y continúa al acabar. La voz neuronal española (Piper, davefx-medium) se ha sintetizado previamente; el navegador reproduce MP3 estándar y concatena los clips de las opciones en el orden barajado. No se fuerza la antigua voz robótica. Si la reproducción falla, se intenta una voz nativa española que indique explícitamente calidad neuronal/premium; si no existe, la pregunta sigue visible y se puede repetir o jugar sin narración.
* Rápido: 12 preguntas por jugador y clasificación final.
* Temporizador opcional, partida guardada en almacenamiento local y respuestas barajadas.
* Selección aleatoria equilibrada por tema y tipo de pregunta, evitando encadenar fechas (máximo una por cada cuatro cuando hay alternativas), dando prioridad moderada a preguntas visuales y nuevas, sin repetir IDs hasta agotar la categoría en el navegador, incluso entre partidas. Cada navegador hace un sorteo independiente; no comparte su historial con otros dispositivos. Las opciones se barajan de nuevo en cada pregunta. Las referencias consultadas y la ficha original aparecen al resolver.

## Banco de preguntas

| Categoría | Original auditado | Nuevas | Total |
|---|---:|---:|---:|
| Geografía | 1.332 | 11 | 1.343 |
| Historia | 1.474 | 130 | 1.604 |
| Arte y literatura | 1.166 | 12 | 1.178 |
| Ciencia y naturaleza | 1.379 | 40 | 1.419 |
| Entretenimiento | 1.326 | 21 | 1.347 |
| Deportes y ocio | 1.170 | 15 | 1.185 |
| **Total** | **7.847** | **229** | **8.076** |

Todas tienen cuatro opciones diferentes, una respuesta marcada y referencia. Se conservan las 7.847 preguntas auditadas (de las 9.375 iniciales), más 229 preguntas suplementarias de formulación variada y sus fuentes institucionales. Historia incorpora 130 preguntas sin fechas, sobre civilizaciones, sociedades, conflictos y conceptos. Consulta [la auditoría original](AUDIT.md), [el registro completo](data/question-audit.csv) y [el banco nuevo](data/extra-questions.json). Las comprobaciones automatizadas y específicas no equivalen a certificar manualmente cada hecho. Las 148 nuevas imágenes locales (98 cuadros, 25 montañas y 25 especies), de dominio público o licencia abierta, tienen atribución al revelar la respuesta y un [manifiesto de fuentes y derechos](data/pictures/manifest.json).

## Usar GitHub Pages

El proyecto es estático y puede desplegarse desde la raíz de la rama `main`.

1. Crea un repositorio público, por ejemplo `trivial-tv`.
2. Sube estos archivos completos, preservando las carpetas.
3. En **Settings → Pages**, elige **Deploy from a branch**, `main` y `/ (root)`, y pulsa Save.
4. Abre la URL que GitHub muestre en Pages (normalmente `https://<usuario>.github.io/trivial-tv/`).

No hace falta instalar ninguna dependencia en el servidor. La carpeta `data/cache/` contiene las respuestas originales de las consultas para regenerar el banco sin descargar datos otra vez.

## Desarrollo

```bash
python tools/build_bank.py
python tools/add_visuals.py
python tests/validate_bank.py
node tests/board-test.cjs
node --check game.js
python -m http.server 8000
```

La primera orden regenera el banco local usando los snapshots; la segunda añade mapas y fichas visuales de química. Si quieres intentar actualizar un snapshot, conserva primero una copia y quita del cache solo el archivo de la consulta que quieras renovar; usa `python tools/build_bank.py --refresh`. El script consulta únicamente los ficheros que falten y omite cuestiones ambiguas según su filtrado.

Pruebas de interacción opcionales: instala Playwright para Node, su Chromium y ejecuta `node tests/playwright-test.cjs`. Para probar la voz neuronal sirve la raíz por HTTP (por ejemplo `python -m http.server 8765`) y ejecuta `node tests/audio-test.cjs`. También puedes ejecutar `python tests/validate_voice.py` (cobertura completa y tramas MP3), `node tests/profiles-test.cjs`, `node tests/profiles-browser-test.cjs` y `node tests/studio-test.cjs` (persistencia, movimiento, cámara y diseño). La ampliación se comprueba mediante `python tests/validate_extra_questions.py`, `python tests/validate_pictures.py`, `node tests/variety-test.cjs`, `node tests/picture-test.cjs` y `node tests/celebration-test.cjs`. Si se modifica el banco original, hay que regenerar el índice y las grabaciones con `tools/render_voice.py`. Para ampliar mediante preguntas suplementarias, usa `tools/extend_voice.py`, que añade clips nuevos sin tocar los paquetes originales. Las cuatro pistas iniciales de tensión se regeneran con NumPy y FFmpeg mediante `python tools/make_tension_music.py`; `tools/make_music.py` conserva la pista original. Las 16 nuevas pistas se generan con `python tools/make_varied_music.py` (libfluidsynth, fuente instrumental libre TimGM6mb, NumPy y FFmpeg). Consulta [créditos y catálogo](audio/music/README.md). Para verificar la lista completa, el salto y la persistencia, sirve la raíz por HTTP y ejecuta `node tests/music-playlist-test.cjs`. El dado y los boings se comprueban con `tests/audio-test.cjs`, y los destinos elevados mediante `node tests/cute-board-test.cjs`. Si usas un Chromium alternativo, indica su ruta mediante `CHROMIUM_PATH`.

## Estructura

* `index.html`, `style.css`, `game.js`, `board.js`: aplicación y grafo del tablero.
* `data/maps.js`: geometría cartográfica simplificada para las preguntas visuales.
* `data/questions.js`: banco que usa el navegador, autocontenido, funciona desde archivos locales.
* `data/questions.json`: mismo banco, formato abierto editable.
* `data/cache/`: snapshots CC0 de Wikidata, reproducibilidad del generador.
* `tools/build_bank.py`, `tools/add_visuals.py`: generadores Python sin dependencias externas.
* `audio/background.mp3` y `tools/make_music.py`: bucle instrumental original y su generador.
* `audio.js`: controles, descarga por rangos y reproducción MP3; `audio/voice/`: clips neuronales empaquetados, índice y [procedencia](audio/voice/README.md); `tools/render_voice.py`: generador local reproducible.
* `board-view.js`: render de perspectiva, vista cercana y animación de rutas. `profiles.js`: almacenamiento de nombres, historial y estadísticas.
* `tests/`: validaciones de contenido, navegación y audio.
* `SOURCES.md`: atribución, fuentes y límites.

No hay cuentas, publicidad, analítica, credenciales ni datos personales de los jugadores en ningún servidor. El juego es una implementación independiente, no afiliada a Nintendo, EA ni Hasbro; no contiene sus gráficos, música, voces ni preguntas. Los nombres, las puntuaciones y la partida se guardan en el navegador utilizado.

## 3.6 · Estudio de temas y ajustes
- **Ajustes** en la barra superior: narración, música, efectos, movimiento suave/reducido y pantalla completa. Abrirlo durante una pregunta pausa el tiempo y, si estaba sonando la narración, la detiene; al cerrar se recupera la pregunta sin modificar la respuesta ni el tiempo restante.
- **Temas**, desde el menú principal y desde Preparación: galería de cinco tableros y cuatro familias de fichas con previsualizaciones. Se escoge un tablero para toda la partida y una ficha para cada jugador; son propuestas de ilustración vectorial original, inspiradas en las estéticas solicitadas, no productos ni recursos oficiales de Marvel, Sylvanian Families o Warhammer.
- El color del jugador, las categorías y las seis casillas de quesito conservan su significado. El tablero temático y las fichas se incluyen en el guardado de partida: iniciar una nueva usa los ajustes elegidos; reanudar conserva su aspecto anterior. Las partidas y estadísticas de versiones anteriores siguen siendo compatibles. Los seis cuarteles muestran un medallón tridimensional de su categoría con un quesito de alto contraste incluso sin fichas encima, y mantienen el distintivo de destino en una tirada.
- Pruebas: `node tests/themes-ui-test.cjs` (galería, mezcla de fichas, persistencia, pausa, navegación con mando y móvil) y `node tests/profiles-test.cjs` / `node tests/profiles-browser-test.cjs`.

### Próximas ideas (aún no implementadas)
- Pruebas de pistas progresivas, secuencias cronológicas e identificación visual, con las alternativas claras y narración natural, evitando exceso de preguntas de fechas.
- Móvil como mando: sala privada con un código/QR y asignación a jugadores, sin publicar respuestas ni datos personales. GitHub Pages sigue sirviendo el juego estático; la comunicación entre dispositivos requerirá un sistema de emparejamiento y un transporte/servidor adicional que funcione con navegadores de Smart TV, con el mando habitual como alternativa.


## 3.7 · Personajes por color
En el estudio de fichas, cada una de las seis posiciones tiene un personaje distinto, no una copia con otro color. La colección de cada familia se puede ver completa aunque jueguen menos de seis personas:
- Marvel (dibujos no oficiales): Caballero Luna, Iron Man, Capitán América, Thor, Ojo de Halcón y Hulk.
- Estética Sylvanian: conejo, zorro, husky, ardilla, koala y oso.
- Gatos: persa, atigrado, azul ruso, siamés, negro y calicó.
- Navidad: muñeco de nieve, Papá Noel, pingüino, galleta de jengibre, cascanueces y elfo.

Las bases mantienen los colores de jugador y el pie de quesitos de siempre. Son SVG ligeros dibujados para el juego, no ilustraciones oficiales ni recursos descargados. Se conservan las preferencias y partidas anteriores. Prueba específica: `node tests/characters-test.cjs` verifica los 24 personajes y su presencia real en la galería, fichas, marcadores y partidas reanudadas.

## 3.8 · Partidas sin repeticiones, ciencia cotidiana y mapas regionales
- El historial de preguntas deja de pertenecer a la partida guardada: se conserva por categoría en almacenamiento local del navegador, aunque se termine o se abandone una partida. Se recupera el historial de la partida anterior si todavía existe al actualizar; las partidas antiguas ya borradas no pueden reconstruirse. Cada categoría recorre su banco antes de repetir IDs; al iniciar un ciclo se evitan las preguntas más recientes si hay alternativas. No se sincroniza entre dispositivos ni funciona si el navegador borra sus datos.
- Ciencia prioriza preguntas generales y variadas. Las preguntas de nomenclatura, números atómicos y biografías científicas se conservan, pero aparecen como máximo una de cada cuatro preguntas de ciencia mientras queden alternativas generales. Se reconocen también otras formulaciones de preguntas de fechas.
- Los mapas conservan la geometría Natural Earth de dominio público y muestran automáticamente la región del país destacado, con contexto geográfico sin etiquetas de respuesta. En TV el mapa ocupa casi media pantalla, con las cuatro opciones grandes al lado.
- Ajustes incluye Animación automática (predeterminada): las TV identificadas y los navegadores con tirones detectados usan movimiento ligero con temporizadores por casilla, sin bucle continuo de cuadros. Se mantienen los sonidos sincronizados, la vista cercana, el tablero completo y las alternativas Suave/Reducido.
- Pruebas: `node tests/history-test.cjs`, `node tests/tv-performance-test.cjs`, `node tests/map-view-test.cjs`, `node tests/variety-test.cjs`.
- La ampliación inicial conserva las 8.076 preguntas de 3.7 y añade 322 de ciencia (1.741 en esa categoría). Deportes aplica también preferencia por datos y reglas variados frente a nacionalidades y biografías cuando quedan preguntas generales. Las ampliaciones siguientes van por tandas; el objetivo de 3.000 por categoría aún no se ha completado.
- Compatibilidad de voz automática para televisores detectados y ajustable desde Ajustes: descarga limitada y cancelable, pregunta completa preparada antes de reproducir, audio WAV PCM cuando el decodificador disponible lo permite, MP3 completo como alternativa, velocidad natural sin procesamiento de tono en modo compatible, música pausada durante la narración. Se conserva la narración neuronal española sin recurrir a síntesis del navegador. La prueba simula Tizen en Chromium; no sustituye una prueba en el Samsung físico.

## 3.9 · Primera tanda deportiva
194 preguntas nuevas de deportes y ocio, en 29 temas, con referencias a federaciones, ligas y editoriales originales. La categoría suma 1.379 preguntas; se preservan las 8.398 de 3.8. [Detalle de la ampliación](data/SPORTS_QUESTIONS_V39.md). La meta de 3.000 se sigue trabajando por tandas sin rellenar artificialmente el banco. Un ensayo sintético con 18.000 filas (3.000 por categoría) en Node, no en la TV, midió aproximadamente 2,1 ms p95 al seleccionar y serializar el historial; la carga inicial y el rendimiento real del televisor requieren una prueba física.

## 4.0 · Nueva tanda de ciencia y deportes
Se agregan 818 preguntas respecto a la 3.9: 568 de ciencia (255 de ciencia general, 93 de informática práctica, 220 de naturaleza, ciencia cotidiana y razonamiento) y 250 de deportes/ocio. Total: **9.410 preguntas**, de las cuales **2.309 de ciencia** y **1.629 de deportes**. No se elimina ninguna de las preguntas publicadas previamente. Todas las nuevas filas incluyen cuatro respuestas, solución y enlace a su referencia; se mantienen fuentes y notas por tanda:
- [Ciencia, primera ola](data/SCIENCE_WAVE1.md), [segunda ola](data/SCIENCE_WAVE2.md) e [informática práctica](data/COMPUTING_WAVE.md).
- [Deportes y ocio, segunda ola](data/SPORTS_WAVE2.md).

El historial sigue contando las preguntas por ID incluso al actualizar el banco. Un ensayo independiente con 18.000 filas de prueba en Chromium (agente de usuario Samsung simulado, CPU ralentizada cuatro veces) midió 8,3 ms p95 al seleccionar y serializar historial en 180 sorteos. No demuestra el rendimiento del televisor físico, pero permite seguir añadiendo contenido sin recortar el banco por principio. La ampliación hacia 3.000 por categoría continúa por tandas verificadas.

## 4.4 · Deportes y ocio más variados
495 preguntas suplementarias con fuentes por fila. **11.117 preguntas** en total: ciencia/naturaleza **3.000**, deportes/ocio **2.645**; las otras categorías se conservan. Se mantienen el tablero circular de 4.2, las 20 pistas de 4.3, la compatibilidad TV, las cuatro alternativas y todos los ID originales. [Detalle y fuentes](data/SPORTS_WAVE5.md). `node tests/full-category-cycle.cjs` comprueba que no se repita ninguna pregunta en los ciclos completos de ciencia y deportes ni en el salto entre ciclos.

## 4.5 · Objetivo de 3.000 preguntas en ciencia y deportes
355 preguntas de deportes y ocio suplementarias con fuentes por fila. **11.472 preguntas** en total, **3.000** de ciencia y naturaleza y **3.000** de deportes y ocio. Las otras categorías, voces anteriores, historial persistente, tablero circular y 20 pistas musicales se mantienen. [Detalle y fuentes](data/SPORTS_WAVE6.md).


## 4.6 · Cerca del tablero, sorteos variados y mapas ampliables
- Cámara cercana automática (hasta 2,8×) al iniciar o retomar un turno. El botón **Ver tablero completo** aleja; vuelve a acercar al pulsarlo de nuevo. Las rutas se encuadran una sola vez al seleccionarlas o mover la ficha, sin seguirla a cada salto. Ambos planos SVG conservan idéntica escala en X e Y: el tablero sigue siendo circular.
- Ficha activa un 23 % mayor, otras fichas un 10 % mayores, medallones de destino y tarjetas del marcador más grandes; quesitos conseguidos y pendientes contrastan por signo y color. La interfaz mantiene los controles de mando y el modo ligero de TV.
- Sorteo independiente por navegador con Web Crypto cuando está disponible (alternativa nativa en TV antiguas). Los temas se ponderan casi proporcionalmente a su número de preguntas, sin dar una probabilidad desmesurada a los que solo tienen una fila. Se conservan las preferencias de contenido variado y el historial local existente; no se repiten IDs hasta agotar cada categoría, no se comparte historial ni se usa un servidor.
- Pulsa el mapa de una pregunta con ratón, táctil u OK del mando para ampliarlo. Pulsa de nuevo, usa **Reducir mapa** o Atrás para cerrar. La vista ampliada conserva exactamente la geometría y no revela etiquetas de respuesta. El temporizador se pausa mientras consultas el mapa.
- Se incluyen las 355 preguntas deportivas y sus audios preparados en la 4.5: 11.472 preguntas narradas, 3.000 por ciencia y deportes. Las demás preguntas, preferencias y partidas se mantienen.
- Pruebas: `tests/circular-board-test.cjs`, `tests/studio-test.cjs`, `tests/random-start-test.cjs`, `tests/full-category-cycle.cjs`, `tests/map-zoom-test.cjs` y `tests/saved-match-upgrade-test.cjs` (requiere PREVIOUS_BUILD_DIR apuntando a 4.4). Simulación Chromium a 1080p, 720p, 1024×768 y móvil; pendiente comprobar el resultado visual en el televisor Samsung físico.


## 4.7 · Bandas sonoras temáticas
- Se conservan las 20 pistas originales de 4.3 y se añaden 20 composiciones instrumentales nuevas: cuatro de aventura anime, cuatro de cine deportivo, cuatro de fantasía mágica, cuatro de ciencia ficción oscura, dos lúgubres y dos épicas. No son arreglos ni versiones de ninguna banda sonora comercial; sus melodías, armonías y arreglos son propios.
- Desde **Ajustes → Bandas sonoras** se pueden activar varios estilos o toda la selección. Los estilos disponibles se alternan mientras queden pistas de otros grupos; cada selección se baraja y se recorre sin repetir pistas hasta completar el ciclo. Cambiar expresamente la mezcla inicia un ciclo nuevo sin repetir la pista que suena. Se guardan los filtros y el ciclo al cerrar el navegador. El historial restante de v4.6 se migra con las 20 pistas nuevas.
- **40 MP3**, unos 45 minutos de música, calidad 44.1 kHz estéreo a 96 kb/s. Nada de sintetizador, streaming ni cuenta externa durante la partida: el televisor carga solamente una pista cada vez y la narración mantiene prioridad. En modo compatible la música se pausa mientras habla la voz.
- [Créditos y composición reproducible](audio/music/README.md). Pruebas: `tests/music-playlist-test.cjs` (40 MP3 reales; alternancia, filtros, recarga y migración) y `tests/audio-test.cjs` (voz, banda sonora, efectos y compatibilidad en Chromium simulando Tizen).
