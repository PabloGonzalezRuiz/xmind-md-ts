# 04D.2.1 — Modelo público de datos XMind (Snowbrush)
Fecha: 2026-12-02. Auditoría estática de fuentes; no ejecución ni certificación Desktop.
Fuente: https://github.com/xmindltd/xmind-model/tree/c448b0fcfc8bee51f68124aae87a57e3947c6b44; commit 2020-06-12, package 1.1.12, MIT (LICENSE verificada, copyright XMind Ltd. 2019). README desaconseja usar directamente; descripción remite a xmind-sdk-js. TypeScript 3.5 y AJV 6 en package.json: no instalar como dependencia del núcleo. No asumir cobertura del XMind actual.
## Inventario
11 esquemas: schema, topic, sheet, theme, boundary, summary, relationship, notes, numbering, marker, image. 20 archivos de modelo TS en src/models (sin subdirectorios). [package.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/package.json), [LICENSE](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/LICENSE), [README.md](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/README.md).
## Modelo de entidades
| Entidad | Campos o comportamiento observado | Referencia |
|---|---|---|
| Workbook | array ordenado de hojas; add/remove/move; undo manager compartido | [src/models/workbook.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/workbook.ts) |
| Sheet | id, title, rootTopic, style, theme, positioning, overlapping, relationships, legend, settings; índice por ID en runtime | [schemas/sheet.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/sheet.json), [src/models/sheet.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/sheet.ts) |
| Topic | id, title, style, class, position, structureClass, branch, width/customWidth, labels, numbering, href, notes, image, children, markers, boundaries, summaries, extensions | [schemas/topic.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/topic.json), [src/models/topic.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/topic.ts) |
| Children | attached, detached, summary, callout; arrays separados y ordenados | [schemas/topic.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/topic.json) |
| Boundary | id, title, range; rango de hermanos | [schemas/boundary.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/boundary.json), [src/models/range-component.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/range-component.ts) |
| Summary | id, range, topicId; referencia a nodo resumen | [schemas/summary.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/summary.json) |
| Relationship | id, title, end1Id/end2Id, controlPoints, style, class | [src/models/relationship.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/relationship.ts), [schemas/relationship.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/relationship.json) |
| Notes | plain.content y html.content.paragraphs con spans anidados; enlaces y estilo | [schemas/notes.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/notes.json), [schemas/schema.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/schema.json) |
| Numbering | numberFormat, prefix, suffix, prependingNumbers=none opcional | [schemas/numbering.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/numbering.json) |
| Marker | markerId; array ordenado | [schemas/marker.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/marker.json) |
| Image | src; esquema mínimo | [schemas/image.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/image.json) |
| Extension | provider, content textual u objetos, resourceRefs; audio, tareas, mapas desequilibrados en API Topic | [src/models/topic-extension.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/topic-extension.ts) |
| Theme | familias estructurales y semánticas, id/title; clases adicionales | [schemas/theme.json](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/schemas/theme.json), [src/models/theme.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/theme.ts) |
| Style | id y properties; get/set/remove por clave | [src/models/style.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/style.ts) |
## Estilos: evidencia y límites
StyleComponent separa clases ordenadas en string de propiedades locales. getClassValue recorre clases de tema y conserva último valor truthy; getStyleValue consulta estilo local por separado. changeStyle elimina valor falsy; registra undo y notifica cambios. Inicializa estilo vacío con UUID cuando falta. No se observa aquí algoritmo completo de precedencia del renderer, herencia por profundidad, paleta Smart Color, Matrix ni layout. No extrapolar a Desktop moderno. getClassList tiene caché inicial [] truthy; Theme.getAllClassNames contiene filtro sin return y condición OR; requieren pruebas, no copiar. [src/models/style-component.ts](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/models/style-component.ts).
## Inconsistencias estáticas
- Topic TS usa width, schema customWidth; TS title obligatorio, schema solo id. No normalizar a ciegas.
- Relationship schema declara end2id pero requiere end2Id; TS usa end2Id. Geometría schema angle/amount, TS comentarios permiten x/y y amount/angle y runtime prefiere x/y.
- StyleData properties any y setValue admite número; schema valores string. ID TS requerido, schema solo properties requerido.
- Schema noteSpan repite textSpan y omite imageSpan de anyOf. Schema principal refiere sheet y otros fragmentos que deben ensamblarse; no tratar schema.json aislado como completo.
- SheetData relationships está tipado como tupla de dos, esquema array; no imponer longitud dos.
- RangeComponent interpreta dos índices decimales y sentinel MASTER_RANGE; no inferir membresía únicamente por posición en IR.
## Correspondencia con IR candidato propio
Referencia: ../../pmd-convergent.md y ../../ir-convergence-candidate.md (U01–U12).
| Dominio | Estado del contrato propio | Acción recomendada |
|---|---|---|
| Identidad | U01/U02, IDs y referencias validados en PMD | conservar ID nativo separado de conocimiento/ocurrencia; no regenerar al mover; remap explícito al copiar |
| Workbook y sheets | U11, envelope candidato; import/export nativo no implementado | archivo ZIP opaco + documento neutral + mapas por hoja |
| Estilos | U03/U12, operaciones set/reset y procedencia por propiedad | conservar clases ordenadas, tema nativo y overrides; simular aparte, no materializar todo |
| Grupos | U07, validación de rangos | convertir range a miembros estables y recalcular al exportar; diagnosticar no contiguos |
| Notas y recursos | U06/U10, bloques y assets; URI no descargadas | distinguir rich/plain, mantener originales y refs xap; no resolver enlaces file/web automáticamente |
| Marcadores | U05, anotaciones tipadas | preservar markerId, orden y grupos; contrastar IDs de marcadores personalizados |
| Extensiones | U08, payload opaco | preservar provider y contenido/recursos; no ejecutar datos embebidos |
| Matrix | U04, descriptor previsto; no esquema Matrix dedicado en fuente histórica | mantener investigación empírica moderna y fixtures; ausencia no prueba inexistencia |
| Edición | eventos y undo de modelo histórico son inspiración | operaciones transaccionales sobre IR, identidad estable, diagnósticos; no importar runtime histórico |
## Puertas de aceptación propuestas XM-MODEL
M01: ensamblar esquemas históricos de forma reproducible sin corregir silenciosamente; catalogar discrepancias. M02: fixture sintético para cuatro clases de hijos y múltiples hojas. M03: clases ordenadas/override/reset y falsy; comparar Desktop moderno. M04: relación con ambos formatos de control points y referencias inválidas. M05: boundary/summary al reordenar y mover. M06: notas mixtas, enlaces, recursos y extensiones desconocidas. M07: Matrix y temas modernos, comparar original/guardado. M08: ciclo nativo de lectura-escritura, ZIP seguro, conservación opaca y diagnóstico de pérdidas. No ejecutadas.
## Decisión provisional
Usar modelo público como evidencia histórica versionada, no dependencia ni fuente única. Contrastar SDK/CLI oficiales actuales y fixtures Desktop autorizados. No modificar código TypeScript/Python, catálogo ni publicar. Prioridad TS-CORE-06/07; 04D continúa.
