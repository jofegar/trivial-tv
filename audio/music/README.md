# Banda sonora original de Trivial TV

20 composiciones instrumentales independientes, concebidas como fondo de concurso (sin voces, melodías ni grabaciones de otros juegos). Cuatro pistas iniciales se conservan; las otras 16 tienen armonía, ritmo, motivos, instrumentación y arreglos originales.

| Pista | Estilo |
|---|---|
| Pistas | Suspense de marimba |
| Cuenta atrás | Pulso de suspense |
| Misterio | Pizzicato |
| En juego | Tensión electrónica |
| Reloj de sombras | Suspense cinematográfico |
| Código rojo | Electrónica |
| Callejón azul | Jazz detectivesco |
| Expedición | Aventura orquestal |
| Observatorio | Ambiente espacial |
| Punto de mira | Espionaje |
| Salón de enigmas | Vals misterioso |
| Circuito neón | Retro electrónico |
| Rumbo sur | Ritmos latinos |
| Última oportunidad | Persecución orquestal |
| Contratiempo | Funk |
| El laberinto | Minimalismo en cinco tiempos |
| Gran final | Concurso épico |
| Luces de ciudad | Jazz eléctrico suave |
| Más allá del mapa | Percusión y cuerdas del mundo |
| Silencio estratégico | Piano noir |

Render reproducible: `python tools/make_varied_music.py` (las cuatro primeras usan `tools/make_tension_music.py`). El generador de las últimas 16 emplea un banco **de instrumentos**, no de canciones: TimGM6mb, Tim Brechbill y David Bolton, GPL-2, distribuido por Debian como timgm6mb-soundfont. No se distribuye el archivo SF2. Código fuente del banco: https://packages.debian.org/stable/timgm6mb-soundfont ; licencia: https://www.gnu.org/licenses/old-licenses/gpl-2.0.html ; puedes indicar otro banco de instrumentos con `SOUNDFONT=/ruta/instrumentos.sf2`. Todas las composiciones se han generado para este proyecto. MP3 estéreo 96 kb/s; normalización de las 20 pistas a -19 LUFS con techo -2.5 dBTP; sin descarga de sintetizador ni banco de instrumentos al televisor.
