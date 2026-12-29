# Banco complementario (v3.3)

229 preguntas originales de cultura general en español. Complementan, sin modificar, las 7.847 del banco auditado. Las preguntas no piden memorizar años; alternan conceptos, personajes, instituciones, historia económica y social, procesos científicos, geografía física y patrimonio, movimientos artísticos, cine, videojuegos y reglas de juego.

| Categoría | Preguntas nuevas |
|---|---:|
| Geografía | 11 |
| Historia | 130 |
| Arte y literatura | 12 |
| Ciencia y naturaleza | 40 |
| Entretenimiento | 21 |
| Deportes y juegos | 15 |
| **Total** | **229** |

Los campos `src` y `sourceUrl` de cada pregunta identifican directamente la fuente. En historia y ciencia, `src` incluye el término de referencia del capítulo de OpenStax consultado. El contenido en español y las alternativas se redactaron específicamente para el juego, no se reprodujeron cuestionarios ajenos. El resto del banco se contrastó con fuentes institucionales: Met, NOAA, USGS, UNESCO, Nobel Prize, AMPAS, Pixar, Lucasfilm, Nintendo, FIDE, IFAB, MLB y COI. Los premios cinematográficos se identifican por edición o película para evitar depender de quién ostenta un récord actual.

Los archivos `extra-questions.json` y `extra-questions.js` contienen los mismos datos, con identificadores propios y orden de respuesta mezclado. La prueba `python tests/validate_extra_questions.py` verifica la equivalencia, la existencia de cuatro alternativas distintas, identificadores y preguntas no repetidos respecto al banco de origen, ausencia de preguntas de año y enlaces de referencia HTTPS. Las fuentes y opciones se comprobaron durante la redacción; la comprobación automática no afirma certificar por sí misma la veracidad del contenido.
