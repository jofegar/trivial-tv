# Auditoría del banco de preguntas (v2.2)

Fecha: **29 de diciembre de 2026.** Banco original: 9.375 preguntas, commit `4a0110ec452d770313277d4993457d5e8b2a43d9`. El [CSV](data/question-audit.csv) registra el enunciado y respuesta previos, el estado, el enunciado final, las alternativas y clave final, la evidencia y el enlace a la fuente para cada identificador.

## Resultado

- 7.847 preguntas activas.
- 2.311 conservadas sin modificación; 5.536 revisadas (redacción. alternativas o clave).
- 268 respuestas cambiadas de texto o valor. incluidas normalizaciones de nombres; no todas implican un error factual.
- 1.528 retiradas: 1.334 sin contrastación adicional suficiente y 194 con otras incidencias de precisión. ambigüedad. nomenclatura. duplicidad o respuesta visible.

| Categoría | Activas |
|---|---:|
| Geografía | 1.332 |
| Historia | 1.474 |
| Arte y literatura | 1.166 |
| Ciencia y naturaleza | 1.379 |
| Entretenimiento | 1.326 |
| Deportes y ocio | 1.170 |

## Método

1. Comparar la respuesta original con su captura de Wikidata y efectuar 44 consultas nuevas, usando valores actuales, todos los rangos no obsoletos, precisión anual y calificadores temporales. Revisar los distractores contra respuestas alternativas conocidas, alias, homónimos y disciplinas relacionadas.
2. Contrastar los 118 elementos con la tabla de [PubChem/NCBI](https://pubchem.ncbi.nlm.nih.gov/periodic-table) y [IUPAC](https://iupac.org/what-we-do/periodic-table-of-elements/), para las 472 preguntas directas e inversas.
3. Consultar los 239 nombres científicos originales mediante [GBIF/Catalogue of Life XR](https://techdocs.gbif.org/en/openapi/) y sustituir sinónimos históricos por nombres aceptados cuando procede. Retirar enunciados con etiquetas comunes erróneas o ambiguas.
4. Verificar códigos de moneda con [ISO 4217 (SIX)](https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html) y [GeoNames](https://download.geonames.org/export/dump/countryInfo.txt). Verificar los contornos con [Natural Earth](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/). Se contrastaron cambios relevantes: [euro de Bulgaria](https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html), [Astaná](https://www.gov.kz/article/19305?lang=en) y [Ciudad de la Paz](https://www.guineaecuatorialpress.com/noticias/decreto_ley_por_el_que_se_declara_la_ciudad_de_la_paz_djibloho_capital_de_la_republica_de_guinea_ecuatorial).
5. Precisar películas por su dirección o año, y obras de arte con fecha/colección si disponible, evitando opciones equivalentes y situaciones geográficas discutidas.
6. Retirar las declaraciones sin referencia registrada cuyo dato no se pudo corroborar; se usaron introducciones enciclopédicas de forma complementaria, sin publicar sus textos. El servidor de Wikipedia limitó consultas adicionales; los resultados no comprobados se han excluido, no se han contado como correctos.

### Evidencia de las preguntas activas

| Fuente de evidencia | Activas |
|---|---:|
| Wikidata con referencia | 6.183 |
| Wikidata + artículo enciclopédico (coincidencia explícita en introducción) | 620 |
| PubChem NCBI + Wikidata | 472 |
| GBIF / Catalogue of Life XR + Wikidata | 216 |
| ISO 4217 / GeoNames + Wikidata | 150 |
| Natural Earth | 137 |
| GeoNames + Wikidata | 69 |

## Alcance y límites

Cada pregunta inicial fue procesada individualmente por controles de datos y se registró su disposición. El resultado de una consulta de Wikidata con referencia registrada no demuestra que se haya leído y confirmado personalmente cada documento de esa referencia. Las coincidencias enciclopédicas son señales complementarias, no una revisión manual de todas las afirmaciones. No se garantiza una exactitud absoluta. Las preguntas retiradas permanecen recuperables mediante el CSV y el historial de Git, pero no se ofrecen durante el juego.

## Reproducibilidad

Los scripts `tools/audit_*.py` permiten consultar las fuentes y generar la auditoría. El banco original puede extraerse desde el commit indicado mediante `git show 4a0110e:data/questions.json > /tmp/questions-original.json`. Ejecutar desde la raíz del proyecto. Los archivos auxiliares de consultas se guardan en `data/audit-cache/` (excluido de Git); no se redistribuyen textos de artículos. Para recrear la comprobación sobre la captura actual, pasar el banco original a `audit_fetch.py`, `audit_metadata.py`, `audit_titles.py`, `audit_species.py` y `audit_backups.py`; recuperar los datos de referencia mediante `audit_external.py`. Ejecutar primero `python tools/audit_bank.py /tmp/questions-original.json --preliminary` (no modifica el banco). `python tools/audit_articles.py` es opcional, debe respetar los límites del servicio y solo busca corroboraciones de los datos sin referencia. Finalmente `python tools/audit_bank.py /tmp/questions-original.json`. Las fuentes pueden variar con el tiempo y por ello una consulta futura no garantiza los mismos resultados. El CSV publicado registra el resultado efectivamente usado.

Pruebas: `python tests/validate_bank.py`, `python tests/validate_audit.py`, `node tests/board-test.cjs`, `node tests/playwright-test.cjs` y `node tests/audio-test.cjs` (navegador Chromium).
