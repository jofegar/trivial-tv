# Imágenes de Trivial TV

Las imágenes se asocian al identificador de una pregunta ya revisada; no modifican su enunciado ni su respuesta. Se obtienen de la declaración **P18 (imagen)** del elemento original de Wikidata y se comprueba la licencia de cada fichero en los metadatos de su página de Wikimedia Commons. Para los cuadros, se exige dominio público y se contrasta el autor con la respuesta existente; además, se aplica un criterio conservador de 80 años desde el fallecimiento de todos los autores. Las fotografías de geografía y naturaleza conservan sus licencias originales (dominio público, CC0, CC BY o CC BY-SA).

Cada copia local se ha redimensionado (máximo 720 píxeles por lado) y convertido a JPEG RGB para funcionar en televisores; no se ha alterado su contenido visual de otro modo. Las copias bajo licencias Creative Commons quedan licenciadas bajo los mismos términos que los originales. Se incluyen autor, licencia, URL de licencia y página original de Wikimedia Commons en `manifest.json`, junto con la identificación Wikidata que enlaza al sujeto de la pregunta. Consultar las páginas originales para los detalles completos de atribución.

La autoría y enlaces del fichero deben aparecer tras revelar la solución, no antes: a menudo coinciden con la respuesta de la pregunta. El nombre de fichero local no contiene ningún título o autor.

Generación: `python tools/collect_pictures.py`. Comprobación: `python tests/validate_pictures.py`.
