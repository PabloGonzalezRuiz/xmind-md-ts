# TS-CORE-06.4 · Códec Matrix experimental

**MATRIX-03 — aceptación mínima Desktop completada (03-12-2026).** Ambas salidas directas del escritor V3 abren; copia de etiquetas guardada por usuario conserva 14/14 IDs y rutas, las dos matrices, orientación, bordes y cabeceras explícitas. Solo título de un subtema posicional y titleUnedited cambiaron, más miniatura regenerada; cero diagnósticos. Junto al guardado anterior de columna conservadora (12/12), se acepta el circuito mínimo con 230 pruebas locales. Pendiente edición estructural general y renombrado de cabeceras mediante escritor.

**MATRIX-03 — aceptación parcial Desktop (03-12-2026).** Primera copia deflated de Matrix por columnas reportada como problemática al abrir. Una copia conservadora con método stored y atributos originales sí abrió. Usuario modificó un subtema y guardó: 12/12 IDs y rutas conservados, orientación, bordes y demás atributos intactos; solo cambió título y titleUnedited, y Desktop regeneró miniatura. El adjunto llamado EtiquetasV2 corresponde a la Matrix por columnas, no a la de etiquetas. Incorporada política compartida de reempaquetado que conserva método de compresión por entrada y marca DOS de directorio; no se presume conservación exacta de todos los metadatos ZIP ni causalidad única del fallo. Pendiente comprobar salida del nuevo código y Matrix con etiquetas en Desktop.

## MATRIX-03 · Reconstrucción vinculada al original

El códec reconoce ahora `org.xmind.ui.spreadsheet` y `org.xmind.ui.spreadsheet.column`, con orientación filas/columnas y bordes merged/unmerged. Sin definición explícita y sin labels de celdas, proyecta slots posicionales sintéticos que nunca se escriben como cabeceras nativas. Las celdas vacías legítimas mantienen estado missing sin diagnóstico por sí solas; asociaciones ambiguas o etiquetas desconocidas sí se diagnostican.

`formatNativeMatrixMarkdown` y `parseNativeMatrixMarkdown` convierten el transporte JSON en un bloque cercado `xmind-matrix` de Markdown experimental. `writeNativeMatrixTransport(sourceBytes, JSON.stringify(transport))` reconstruye el subárbol original en una copia ZIP, admite exclusivamente cambios de títulos de topics existentes. Comprueba SHA-256 del archivo, inventario de entradas, ruta e identidades, metadatos de hoja, igualdad del resto del subárbol y relectura de salida. Rechaza cambios de otros campos, IDs o topología, incluso si se editan manualmente en el bloque. Miniaturas y XML de compatibilidad se conservan hasta que Desktop los normalice; no es una exportación autónoma ni gramática PMD estable.

Ensayo local con cinco archivos autorizados (seis matrices): reconstrucción sin edición con igualdad JSON completa, y edición de título con todas las identidades/rutas conservadas. No se publican los originales ni derivados privados. Aceptación de apertura y guardado Desktop pendiente.

03-12-2026. Implementación de la proyección nativa propuesta en MATRIX-01. Solo datos sintéticos públicos en el laboratorio; los originales privados del usuario no se publican ni se modifican. No se cambia TreeTable ni el IR histórico.

```ts
import { readNativeEnvelope, projectNativeMatrices, createNativeMatrixTransport, parseNativeMatrixTransport } from 'xmind-md-ts';

const envelope = readNativeEnvelope(bytes);
const matrices = projectNativeMatrices(envelope);
const matrix = matrices[0];
if (matrix) {
  const json = JSON.stringify(createNativeMatrixTransport(envelope, matrix));
  const restored = parseNativeMatrixTransport(json);
  console.log(matrix.visualColumns, matrix.rows, restored.rootTopic);
}
```

## Proyección

| Elemento | Semántica |
|---|---|
| Matrix | Solo `org.xmind.ui.spreadsheet`, en raíz de hoja o rama anidada |
| Columnas | Extensión del mismo proveedor, entrada `columns`; orden literal, valor y tipo de descriptor preservados |
| Columna principal | `leading-column`; proyección visual primero conforme a evidencia observada, no alterar orden original |
| Fila | Topic hijo attached de la raíz Matrix; representa también la celda principal |
| Celda | Hijo attached de la fila; asociación por label exacto, no por índice |
| Slot | Estado resolved/missing/ambiguous, con todos los candidatos conservados |
| Identidades | Rutas y nativeId procedentes de envelope; no se generan ni se reutilizan IDs automáticamente |

La proyección no interpreta texto `true`, `false` o números como órdenes ni cambia estilos efectivos. Estilos, notas, marcadores, recursos, extensiones y propiedades opacas permanecen en `raw`; no se infieren anchos ni estilos de encabezado. La presencia de labels en ramas comunes no constituye Matrix. Diagnóstico de columnas duplicadas/desconocidas, tipo principal, etiquetas, IDs ambiguos, filas/celdas faltantes o múltiples; conservar el dato, no corregirlo. Un resultado inválido puede inspeccionarse, pero no se autoriza su edición automática.

## Transporte JSON candidato

`xmind-matrix-transport-draft-1`: hash archivo origen, ID hoja, ruta raíz, metadatos de hoja sin rootTopic duplicado, subárbol original completo y lista de entradas ZIP con hash/tamaño. `createNativeMatrixTransport` verifica pertenencia a la instantánea exacta. Lectura JSON delimitada por el llamador y validación de estructura; no se ejecutan extensiones. Conserva propiedades semánticas JSON en ida y vuelta experimental, no garantiza el texto original del JSON ni precisión de cifras fuera de la representación JS. Los bytes binarios permanecen en el envelope/archivo de origen; este transporte no es un `.xmind` autónomo ni una nueva gramática PMD estable. El escritor nativo posterior verificará origen, recursos y ausencia de pérdida.

## Pruebas y estado

Fixture sintético `fixtures/native-matrix.json`: Matrix anidada, tres columnas (principal al final de declaración), dos filas y cuatro celdas en distintos órdenes físicos, estilo, nota, marcador, recurso y campos opacos. Siete pruebas: detección/visual, reordenación, transporte, columnas duplicadas, celdas/etiquetas conflictivas, ramas normales y raíz de hoja. Bundle verifica Matrix y transporte en navegador usando el mismo archivo sintético. No se certifica apertura/edición/guardado Desktop; 06.5 escritor nativo, después conformidad y aceptación con los cuatro mapas privados autorizados.

**Cierre experimental (03-12-2026):** `c9a0422`, 221/221 pruebas y ocho workflows correctos: [CI Ubuntu/Windows y Chrome real](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46994187025), [PMD diferencial](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46994186877), [laboratorio](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46994186881), [distribución](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46994186914), SDK, licencias, artefacto Desktop y preflight. `5545ca3` únicamente renueva artefacto AUD-009. Proyección y transporte sintéticos verificados; aceptación visual y escritura nativa pendientes. Siguiente 06.5. Sin publicación ni fusión.
