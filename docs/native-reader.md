# TS-CORE-06.1 · Lector nativo ZIP/JSON

Primer incremento del códec, 02-12-2026. Usa fflate 0.8.3 (MIT), evaluado anteriormente en 04D.4. No usa el SDK exportador para leer. Conserva archivo original y copia de bytes descomprimidos por entrada; no abre URLs, no extrae recursos a disco, no escribe archivos, no altera Python ni AstroXmind.

```ts
import { readNativeXMindFile } from 'xmind-md-ts/node';

const doc = await readNativeXMindFile('mapa.xmind');
console.log(doc.sheets.map(s => ({ id: s.id, title: s.title, topics: s.topics.length })));
```

En navegador: `readNativeXMindBlob(file)` desde `xmind-md-ts/browser`; en memoria `readNativeXMind(Uint8Array)` desde el núcleo. El JSON se decodifica como UTF-8 y se conserva la representación original en las entradas; el objeto JSON es una vista, no sobrescribe bytes originales. Se indexan hojas, topics, clases de estructura, colecciones y padres sin regenerar IDs. No se infieren columnas Matrix ni se modifica el modelo. Campos de temas, extensiones, relaciones, estilos, recursos y propiedades desconocidas quedan en raw o en bytes.

## Límites y alcance

Tamaño comprimido, tamaño por entrada y total, número de entradas, JSON, cantidad y profundidad de topics son límites configurables. Inventario previo y descompresión por bloques; cotejo de nombres, compresión y tamaños con el inventario. Se rechazan archivos sin `content.json`, JSON no válido y formatos de compresión no admitidos; metadata y manifest ausentes producen diagnóstico. Los adaptadores comprueban tamaño antes de materializar datos. El lector conserva los nombres como datos, nunca como rutas de extracción.

SHA-256 permite cotejar bytes (no es validación CRC ni certificación de autenticidad). No se certifica todavía integridad CRC del contenedor, tratamiento de todas las variantes ZIP, entradas no confiables ni seguridad final. No activar importación de datos no confiables; endurecimiento y verificación se mantienen como puertas de TS-CORE-06/07/09. Matrix es identificable, pero su proyección y round-trip siguen pendientes. Archivos XML legacy no admitidos. No se certifica apertura/guardado Desktop por la lectura automática de un archivo.

## Evidencia

Fixture sintético con Matrix, columna, flotante, recursos y campos desconocidos; archivo público AUD-009 generado por SDK (datos ficticios, no original privado de Pablo). Pruebas sobre preservación de bytes, hashes, estructura, lectura Node/Blob, entradas de directorio, límites ordinarios y diagnósticos. Bundle browser compara el contenido y el inventario/hash de AUD-009 con Node.

**Cierre del primer lector (alcance experimental):** revisión `09f315d`, 202/202 pruebas locales, `npm run verify` y ocho workflows remotos correctos, incluidos [CI Ubuntu/Windows y Chrome real](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46989868108), [PMD diferencial](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46989868105), [laboratorio](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46989868102) y [distribución](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46989868084). HEAD posterior `4213c8c` solo renueva el artefacto AUD-009. El siguiente incremento 06.2 desarrollará el envelope y la preservación/proyección nativa; completar controles de integridad, compatibilidad y aceptación Desktop antes de declarar códec completo. Sin publicación ni fusión.
