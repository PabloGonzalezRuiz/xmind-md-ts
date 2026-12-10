# TS-CORE-06.2 · Preservación y modelado nativo

Fecha: 03-12-2026. Perfil candidato `xmind-native-envelope-draft-1`, no versión del IR estable. Se construye sobre 06.1, sin tocar el original, sin incorporar dependencias y sin escribir archivos.

## Contrato

```ts
import { readNativeEnvelope } from 'xmind-md-ts';

const model = readNativeEnvelope(bytes);
const sheet = model.sheets[0];
console.log(sheet?.fields, sheet?.topics, model.resources, model.coverage);
```

| Capa | Responsabilidad |
|---|---|
| Archivo y entradas | Copias de bytes originales, inventario completo, hashes de documento y entradas |
| JSON nativo | content, metadata y manifest completos; `raw` de cada entidad comparte esa misma instantánea |
| Inventario de campos | Todo campo de primer nivel de cada hoja/topic se clasifica por categoría o `opaque`; valores literales intactos, incluso los subcampos no interpretados |
| Topología | Índice por hoja y topic, ruta exacta al JSON (segmentos de clave/índice), padre y colección |
| Identidad | ID/revisión nativos intactos; claves ordinales de instantánea no son IDs persistentes |
| Referencias | Extremos de relaciones y topicId de summaries; resuelto, ausente o ambiguo sin inventar destinos |
| Recursos | Referencias explícitas `image.src`, `href`, recursos de marcadores; enlaza URIs de rutas nativas observadas a entradas exactas, no descarga ni deduce aliases |

Las categorías de propiedades se derivan del [catálogo nativo](research/xmind/xmind-json-property-catalog.md). `theme`, `style`, `extensions`, `children`, `notes` y demás conservan los objetos completos con subclaves y tipo original, sin convertir unidades. La clasificación indica reconocimiento de familia, no soporte semántico completo. El conteo de cobertura incluye campos de primer nivel de hojas/topics, no cuenta una segunda vez subclaves arbitrarias: esas subclaves permanecen en el JSON y los bytes originales. No se crea una segunda fuente de verdad.

La instantánea, campos, rutas, referencias y entradas se congelan recursivamente; los métodos de lectura devuelven copias de bytes. El lector anterior conserva su semántica. Para futuros planes de edición, la ruta JSON exacta se conserva incluso cuando un array incluye valores no indexados. Los IDs repetidos se diagnostican sin renombrar; se resuelven relaciones dentro de cada hoja, no se presume identidad global. Valores externos y formatos URI desconocidos se conservan; no se abren. No se ejecutan extensiones ni marcadores. Las propiedades nativas de Matrix se clasifican, sin interpretar todavía labels/columnas.

## Validación

Seis ensayos nuevos: cobertura total, preservación literal y opaca, rutas exactas, referencias, recursos, copias independientes, inmutabilidad, ambigüedad y archivo AUD-009 sintético público. Se coteja la proyección en Node/Chrome mediante el bundle desde el paquete instalado. El perfil sigue experimental hasta completar el códec y Desktop. Conservación de bytes no certifica CRC, autenticidad, precisión de una reserialización JSON posterior ni compatibilidad de archivo reescrito: el escritor debe respetar los datos originales sin pérdida. No se activa importación de datos no confiables.

**Cierre experimental (03-12-2026):** `b192884` verificada, 208/208 pruebas locales y ocho workflows correctos: [CI Ubuntu/Windows y Chrome real](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46991335800), [PMD diferencial](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46991335970), [comparación](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46991335920), [distribución](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46991335754), SDK, licencias, artefacto Desktop y preflight. El mapa AUD-009 de la revisión probada tiene una hoja, siete topics, cuatro entradas ZIP y 38 campos de entidad (36 clasificados y dos opacos, todos preservados). `b974738` únicamente actualiza el artefacto AUD-009. Siguiente 06.3, identidad/referencias y después Matrix; no fusionar/publicar. No se afirma todavía reversibilidad mediante escritura.
