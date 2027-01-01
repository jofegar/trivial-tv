# Banda sonora original de Trivial TV

40 composiciones instrumentales independientes, concebidas como fondo de concurso (sin voces, melodías ni grabaciones de otros juegos). Las 20 pistas iniciales se conservan íntegramente; 20 nuevas composiciones de temática cinematográfica se añaden en v4.7.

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


## Nuevas composiciones v4.7

| Colección | Pistas |
|---|---|
| Aventura anime | Nebulosa de jade · Horizonte azul · Arena celeste · Cielo de cometas |
| Cine deportivo | Último entrenamiento · Un paso más · Luz del estadio · La remontada |
| Fantasía mágica | Bosque de luciérnagas · Salón de cristal · Mapa de estrellas · Despertar del reino |
| Ciencia ficción oscura | Umbral de hierro · Órbita sin sol · Catedral en ruinas · Legión estelar |
| Lúgubre | Campanas de ceniza · La noche sin luna |
| Épica | La última frontera · Corona de fuego |

Las nuevas pistas duran de 63 a 86 segundos, unos 23,8 minutos adicionales. Se han escrito independientemente con células melódicas propias, armonías variadas, siete instrumentos GM y percusión, secciones de desarrollo, introducción y cierre. No incluyen versiones, extractos ni grabaciones de ninguna obra existente. Render: `python tools/make_cinematic_music.py` con el mismo banco TimGM6mb (no incluido en la web). Normalizadas a aproximadamente -19 LUFS y codificadas en MP3 estéreo 44.1 kHz/96 kb/s. Se conservan byte a byte los 20 MP3 anteriores.
