# TS-CORE-05 · API del núcleo TypeScript

API ESM `0.1.0`, candidata privada, independiente de la versión del IR. El paquete conserva el comando `xmind-md`, sus argumentos, formatos, modos de exportación, mensajes y códigos de salida. No se publica ni se fusiona a main en esta fase.

| Entrada de paquete | Responsabilidad | Entorno |
|---|---|---|
| `xmind-md-ts` | Markdown/PMD, IR, validación, estilos, convergencia, JSON y SVG como datos | Node y navegador con DOM |
| `xmind-md-ts/node` | Núcleo y exportación de archivos SVG/XMind con el SDK histórico | Node |
| `xmind-md-ts/browser` | Núcleo y Blob JSON/SVG, sin SDK ni filesystem | Navegador con DOM |
| `xmind-md` | Coordinación CLI y E/S | Node |

## Uso desde otro proyecto

Instalar el tarball generado localmente (`npm install ./xmind-md-ts-0.1.0.tgz`). Importar por nombre de paquete, sin rutas internas `dist`. El consumidor no necesita ejecutar el CLI.

```ts
import { parseMarkdown, validateIrDocumentComplete, serializeIrJson } from 'xmind-md-ts';

const ir = parseMarkdown('# Mapa\n\n## Tema\n\nContenido', { sourcePath: '/maps/demo.md' });
const validation = validateIrDocumentComplete(ir);
if (validation.valid) {
  const json = serializeIrJson(ir);
  // Entregar json al editor o almacén elegido por el consumidor.
}
```

Para PMD, `parsePmdConvergent(source, sourcePath?, options?)` retorna `{ candidate, coverage }`; `validatePmdConvergentCandidate` revalida el JSON leído. `parsePmdDraft` permite inspeccionar sintaxis, contenido, normalización, estilos y procedencia. `importConvergentIr` mantiene la importación histórica de IR. No cambiar las versiones de esquema ni confundir el perfil candidato con IR estable.

```ts
import { createSvgBlob } from 'xmind-md-ts/browser';
import { renderSvg } from 'xmind-md-ts';

// Renderiza un IR histórico validado, sin guardar archivos.
const result = renderSvg(ir);
const { blob, diagnostics } = createSvgBlob(ir);
```

En Node: `exportSvgFile(ir, { outputPath })` y `exportXMindFile(ir, { outputPath })` desde `xmind-md-ts/node`. El SDK actual es solo exportador; lectura y escritura nativas de paquetes XMind, recursos opacos y Matrix quedan en TS-CORE-06.

## TS-CORE-06.1 · Lectura nativa (incremento)

`readNativeXMind(bytes)` acepta `Uint8Array`; `readNativeXMindFile(path)` en `/node` y `readNativeXMindBlob(blob)` en `/browser` ofrecen E/S explícita de lectura. Retorna el inventario ZIP, SHA-256 por entrada y archivo, JSON moderno original, proyección de hojas y topics, y diagnósticos. `originalBytes()` y `entry.readBytes()` entregan copias. No hay escritura ni conversión a IR/PMD todavía. Véase [informe de alcance](native-reader.md).

## TS-CORE-06.2 · Envelope nativo

`readNativeEnvelope(bytes)` (núcleo/Node/navegador) construye una instantánea inmutable con clasificación total de propiedades de hoja/topic, rutas JSON exactas, topología, referencias y recursos diagnosticados. Consultar [contrato de preservación](native-envelope.md). No aplica transformaciones ni escribe `.xmind`.

## TS-CORE-06.3 · Identidades y referencias

`indexNativeIdentities(envelope)` identifica entidades nativas por tipo y ámbito, resuelve referencias explícitas y miembros de Summary/Boundary. `compareNativeTopicIdentities(before, after)` compara instantáneas sin reconciliar ni editar datos. Véase [contrato](native-identities.md).

## TS-CORE-06.4 · Matrix nativa

`projectNativeMatrices(envelope)` proyecta matrices nativas explícitas, columnas declaradas/visuales, filas y celdas asociadas por labels. `createNativeMatrixTransport(envelope, matrix)` y `parseNativeMatrixTransport(json)` permiten transporte JSON experimental del subárbol nativo. Véase [contrato Matrix](native-matrix.md). No genera archivo XMind ni modifica el parser PMD estable.

## Portabilidad y contrato

- El núcleo no importa `node:*`, CLI, SDK XMind ni `fs`. SHA-256 y UUIDv5 de recursos conservan bytes e IDs; se usan `@noble/hashes` (MIT, 2.4.0; SHA-1 solo para identidad histórica, no firma). `path-browserify` (MIT, 1.0.1) procesa rutas virtuales y nombres sin CWD; el adaptador Node conserva la política de rutas previa. No se han cambiado otros números de versión de dependencias existentes; esbuild 0.28.2 dev ya estaba transitivamente instalado.
- En el núcleo `assetRootDirectory` representa una raíz lexical virtual POSIX, relativa a `/` si no es absoluta. Se normalizan separadores de nombre; no representa acceso a disco ni garantías de sandbox. Para rutas reales de Node usar el adaptador `/node` (también lo utiliza el CLI).
- La API es síncrona para análisis/validación/renderizado en memoria; los exportadores de archivos de Node son asíncronos. No se realizan descargas ni escrituras por el núcleo. El consumidor decide cuándo persistir.
- Portabilidad verificada mediante esbuild sin shims de módulos Node. Remark usa DOM para entidades nombradas; el navegador objetivo actual es una página con DOM, no worker. AJV conserva compilación dinámica de esquemas; restricciones CSP estrictas y ejecución en worker se deberán evaluar antes de integrar un entorno que las exija. No se relajan controles de la aplicación para hacerlo funcionar.
- No se añade nueva lógica de conversión nativa, no se modifica Python ni AstroXmind. La identidad y el contrato de CLI anteriores son criterios de regresión.

## Comprobaciones

`npm run verify` incluye 196 pruebas, compilación, comprobación del bundle browser sin módulos Node, paridad de resultados legacy/PMD/IR/SVG, ejemplos y paquete instalado limpio. El paquete se importa por sus tres entradas públicas y se comprueban sus declaraciones desde un consumidor TypeScript externo. `npm run verify:browser -- --chrome` añade el ensayo en Chrome real de CI.

**Cierre verificado (02-12-2026):** revisión `9fddc0d`, ocho workflows correctos; [CI Ubuntu/Windows y Chrome real](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46987292154), [distribución](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46987292230), [PMD diferencial](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46987292257) y [laboratorio experimental](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46987292165). TS-CORE-05 terminada; TS-CORE-06 sigue. No hay publicación npm ni integración productiva en AstroXmind.
