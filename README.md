# Trivial TV — Noche de preguntas

Juego independiente de cultura general, inspirado en la mecánica clásica de preguntas y quesitos. Diseñado para navegador de Smart TV Samsung (Tizen), ordenador y móvil. No necesita servidor, API de pago, instalación ni conexión a un servicio de preguntas durante la partida. No es una aplicación oficial de Trivial Pursuit.

## Jugar

Abre `index.html`. Desde un alojamiento web, basta con abrir su URL en el navegador de la TV. Usa ↑ ↓ ← → para pasar entre botones y OK/Enter para seleccionar. También acepta ratón, táctil y teclado. La compatibilidad concreta depende de la versión del navegador Tizen; la prueba en la TV física queda pendiente.

* 1–6 jugadores locales. Nombres personalizables.
* Clásico: dado, dos direcciones, tablero de 24 casillas, seis quesitos, reto final.
* Rápido: 12 preguntas por jugador y clasificación final.
* Temporizador opcional, partida guardada en almacenamiento local y respuestas barajadas.
* Sin repetición de una pregunta en la misma categoría hasta agotar sus preguntas. Las referencias de Wikidata aparecen al resolver.

## Banco de preguntas

| Categoría | Preguntas |
|---|---:|
| Geografía | 1.495 |
| Historia | 1.650 |
| Arte y literatura | 1.320 |
| Ciencia y naturaleza | 1.421 |
| Entretenimiento | 1.400 |
| Deportes y ocio | 1.950 |
| **Total** | **9.236** |

Todas tienen cuatro opciones diferentes, una respuesta marcada y un identificador de referencia. Se han generado automáticamente con datos estructurados de Wikidata; no se han revisado una a una editorialmente. La ficha de referencia permite comprobar y corregir cualquier dato dudoso.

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
python tests/validate_bank.py
node --check game.js
python -m http.server 8000
```

La primera orden regenera el banco local usando los snapshots. Si quieres intentar actualizar un snapshot, conserva primero una copia y quita del cache solo el archivo de la consulta que quieras renovar; usa `python tools/build_bank.py --refresh`. El script consulta únicamente los ficheros que falten y omite cuestiones ambiguas según su filtrado.

Pruebas de interacción opcionales: instala Playwright para Node, su Chromium y ejecuta `node tests/playwright-test.cjs`. Si usas un Chromium alternativo, indica su ruta mediante `CHROMIUM_PATH`.

## Estructura

* `index.html`, `style.css`, `game.js`: aplicación.
* `data/questions.js`: banco que usa el navegador, autocontenido, funciona desde archivos locales.
* `data/questions.json`: mismo banco, formato abierto editable.
* `data/cache/`: snapshots CC0 de Wikidata, reproducibilidad del generador.
* `tools/build_bank.py`: generador Python sin dependencias externas.
* `tests/`: validaciones de contenido y navegación.
* `SOURCES.md`: atribución, fuentes y límites.

No hay cuentas, publicidad, analítica, credenciales ni datos personales de los jugadores en ningún servidor. Los nombres, las puntuaciones y la partida se guardan en el navegador utilizado.
