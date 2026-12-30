# Ampliación de ciencia y naturaleza (v3.8)

El banco base de 1.379 preguntas de ciencia contenía 691 preguntas de años de nacimiento (50,1 %), 216 de nomenclatura científica de especies (15,7 %) y 472 de elementos, símbolos o números atómicos (34,2 %). Se mantienen todas las preguntas existentes y sus identificadores.

La primera ampliación añade 322 preguntas nuevas de aplicación, conceptos y cultura científica, sin memorizar fechas ni nombres científicos latinos. Los identificadores son `extra-sci-v34-*`. Con las 40 suplementarias previas, el total de ciencia y naturaleza pasa a 1.741 (1.379 + 362).

| Tema | Preguntas |
|---|---:|
| Astronomía | 60 |
| Informática | 54 |
| Cuerpo humano | 44 |
| Física | 33 |
| Química | 29 |
| Geología | 22 |
| Ecología | 21 |
| Zoología | 16 |
| Botánica | 14 |
| Microbiología | 10 |
| Genética y evolución | 8 |
| Tecnología energética | 6 |
| Meteorología | 5 |
| **Total** | **322** |

Las preguntas originales se redactaron en español, con cuatro respuestas distintas, orden mezclado y una fuente directa en `sourceUrl`. Para los conceptos científicos se consultaron los capítulos correspondientes de los libros OpenStax (Biology, Astronomy, Anatomy and Physiology, Physics, Chemistry). Las cuestiones adicionales están basadas en fuentes de NASA, NOAA, USGS, NPS, Department of Energy, MDN, NIST, CISA e IBM. Los campos `src` identifican la fuente y término cuando procede. No se reprodujeron cuestionarios ajenos. No son consejos médicos.

Validación: `python tests/validate_extra_questions.py` confirma JSON/JS equivalentes, cuatro alternativas, identificadores únicos, ausencia de preguntas sobre años y duplicados normalizados. Las 229 preguntas suplementarias anteriores se compararon con la revisión Git previa, y no se ha modificado ninguno de sus campos.
