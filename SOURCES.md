# Fuentes y procedencia
Los datos estructurados proceden de [Wikidata](https://www.wikidata.org/) a través de su [Query Service](https://query.wikidata.org/). Los datos estructurados se ofrecen bajo [CC0](https://www.wikidata.org/wiki/Wikidata:Licensing). Cada pregunta contiene el QID de su fuente y el juego enlaza a su ficha una vez resuelta.

Captura: 29 de diciembre de 2026. Las consultas y las reglas de generación se conservan en tools/build_bank.py. Los snapshots originales se guardan en data/cache. La selección de las respuestas y la redacción de las preguntas se generan en el proyecto; no se han copiado bancos comerciales de preguntas. No contiene melodías ni grabaciones ajenas. La música instrumental de fondo es original, creada para este proyecto.

Se usaron propiedades Wikidata para capitales, país, divisas, fechas de nacimiento y fallecimiento, tratados, autoría, creadores, obras literarias, química elemental, nombres científicos, lugar de nacimiento, cine, series, disciplinas deportivas, clubes y ciudadanía.

Auditoría del 29 de diciembre de 2026: se cotejaron las 9.375 fichas originales con declaraciones actuales, rangos, precisión temporal, opciones alternativas y evidencia adicional. Para elementos se contrastaron número y símbolo con [PubChem](https://pubchem.ncbi.nlm.nih.gov/periodic-table); para taxonomía, [Catalogue of Life XR a través de GBIF](https://techdocs.gbif.org/en/openapi/); para monedas, [ISO 4217, SIX](https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html) y GeoNames; para mapas, Natural Earth. Cuando una declaración de Wikidata no tenía referencia registrada, se buscó corroboración adicional explícita, y se retiró si no se obtuvo. El registro [question-audit.csv](data/question-audit.csv) conserva un resultado y sus fuentes por pregunta; [AUDIT.md](AUDIT.md) explica el método y sus límites.

Las declaraciones con referencia registrada en Wikidata se han contrastado con el dato estructurado, no con la lectura editorial de cada documento primario enlazado. La revisión de introducciones enciclopédicas fue una comprobación textual complementaria, que no garantiza independencia entre fuentes. Las preguntas temporales se fechan explícitamente. Ninguna base colaborativa garantiza infalibilidad; las fuentes enlazadas facilitan revisiones posteriores.

## Mapas y referencia de diseño
Los contornos de países son datos de dominio público de [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), versión de baja resolución, archivo [ne_110m_admin_0_countries.geojson](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson). Los dibujos, la transformación SVG y las opciones de respuesta son propios. Los límites tienen finalidad lúdica, no constituyen una postura sobre disputas territoriales.

La referencia de los tres modos de la edición de consola de 2009 es el [anuncio oficial de EA](https://news.ea.com/press-releases/press-releases-details/2009/EA-Releases-TRIVIAL-PURSUIT-on-All-Major-Gaming-Consoles/default.aspx) y su [manual de consola](https://epix.xbox.com/shaxam/0201/ea/8b/ea8b8314-e705-4118-a473-e56493378aef.pdf?v=1). Todas las interfaces, textos de ayuda, bancos de datos y gráficos de este proyecto son propios o se basan en datos abiertos; las mecánicas y la entrada se han adaptado al navegador y un mando compartido.

## Audio
Melodía original de 30 segundos, sintetizada por tools/make_music.py exclusivamente para el juego. No reproduce canciones o música de las ediciones comerciales.

La narración usa la voz española que proporcione el navegador y, en ausencia de esta, una aplicación independiente de [meSpeak.js 2.0.7](https://www.masswerk.at/mespeak/) que genera WAV localmente. La distribución y fuente completas relevantes y su licencia GPL-3.0 se encuentran en vendor/mespeak. El adaptador genérico renderer.html se distribuye bajo GPL-3.0-or-later.
