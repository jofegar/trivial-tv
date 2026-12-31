# Voz neuronal en español de España

Estas grabaciones se han sintetizado localmente con **Piper** y la voz **es_ES-davefx-medium**. No se envían las preguntas a un servicio de voz ni se paga ninguna API; la televisión solo reproduce MP3. Las alternativas se ensamblan en el mismo orden aleatorio que muestra el juego. La voz procede del modelo del proyecto Piper, no de un intérprete contratado para este juego.

- Motor de síntesis: Piper 1.9.3, https://github.com/OHF-Voice/piper1-gpl (GPL-3.0; usado como herramienta de generación, no se distribuye el ejecutable ni el modelo con el juego).
- Modelo (repositorio de voces MIT) y ficha de procedencia: https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_ES/davefx/medium ; ficha: https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/davefx/medium/MODEL_CARD
- Dataset de la voz: https://github.com/OHF-Voice/voice-datasets ; licencia **CC0** según la ficha del modelo (la base flamenca rdh se licencia también CC0).
- Método de generación reproducible: `tools/render_voice.py` (el motor y archivo ONNX se descargan únicamente en el ordenador que prepara los MP3).

La narración requiere servir el juego por HTTP(S), incluido GitHub Pages; abrir directamente un archivo local en un navegador que prohíba XMLHttpRequest desde `file://` no activa las grabaciones.

El archivo `index.json` relaciona el texto exacto de cada pregunta y de cada alternativa con un clip MP3; cada `pack-xxx.mp3` concatena clips MP3 independientes, permitiendo su lectura por rangos. El código de narración recorta esos rangos y une los clips en memoria en el orden elegido por la partida. Si el navegador no consigue reproducir el archivo por URL de Blob, se intenta con una URL de datos. El reproductor no recurre a sintetizadores de voz del navegador: si no puede reproducir los MP3, mantiene la pregunta visible y ofrece reintentar. En televisores identificados como Smart TV/Tizen o si se habilita manualmente Compatibilidad, la voz se reproduce a su velocidad de grabación, sin cálculo de tono en tiempo real; cuando el navegador admite decodificación Web Audio, el MP3 completo se decodifica a un único WAV PCM antes de reproducir. Si no, se utiliza el MP3 completo ya descargado. Se pausa la música durante la voz y se reanuda al acabar. En otros navegadores se conserva la velocidad 0,84 y la reducción de volumen de la música. El modo de compatibilidad es persistente; se limitan las solicitudes simultáneas y se cancelan al abandonar la pregunta.

SHA-256 del archivo del modelo usado: `d2c9224e122321aac3c33343957fff4d0f465226cb74c66b0f520ca3f8c0dd07` (modelo davefx-medium actual en el momento de generar estas grabaciones). El codificador produce MP3 mono CBR a 32 kb/s, 22.05 kHz; no requiere codecs de voz especializados ni un motor neuronal en el navegador.

## Ampliación v3.3

La narración de las 229 preguntas suplementarias se añadió con `tools/extend_voice.py` usando el mismo modelo y parámetros. Los 142 paquetes anteriores conservan sus bytes e identificadores; se añadieron los paquetes 142–150. El índice cubre 8.076 preguntas y 13.401 fragmentos.

## Ampliación v4.1

Banco de 10.622 preguntas, con 3.000 de ciencia y naturaleza y 2.150 de deportes y ocio. Se han añadido 1.212 preguntas al banco v4.0, conservando todas las anteriores; narración incremental del mismo modelo y orden aleatorio de las alternativas. Índice con 24,598 clips y 267 paquetes. Los 210 paquetes de v4.0 conservan todos sus bytes y referencias.

## Ampliación v4.4

11.117 preguntas narradas, incluidas 495 nuevas de deportes y ocio (2.645 en esa categoría). 26.742 clips en 289 paquetes; los 267 paquetes de v4.3 y sus referencias se mantienen idénticos. Ampliación con el mismo modelo Piper, paquetes nuevos 267–288, sin volver a codificar las grabaciones existentes.
