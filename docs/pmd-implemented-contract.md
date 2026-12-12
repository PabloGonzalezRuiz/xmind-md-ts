# PMD — contrato de implementación vigente (PMD-AI-02)
Fecha 2026-12-10. Baseline de código consumido por AstroXmind: da322a39c85a583df1020c8d2f07d68e88767965 (fix/tt-wrap-01-pinned). Auditoría estática, no certificación nueva. No cambia la gramática ni el código.
## Perfiles
- Markdown enriquecido histórico IR v1: docs/grammar.md, directivas :::xmind. No es el PMD documental.
- PMD documental 1.0: src/pmd/syntax.ts, parsePmdSyntax; parsePmdConvergent (docs/pmd-convergent.md) añade validación y resolución de catálogo/IR candidato. No confundir aceptación sintáctica con exportación nativa completa.
- TT05 ligado a archivo: src/adapters/xmind/native-treetable-pmd.ts; PMD documental con extensiones de origen y proyección Markdown compacta para Astro. No es un generador XMind arbitrario.
## PMD documental: sintaxis verificada
Front matter obligatorio delimitado por --- y cierre --- o ...; pmd_version string "1.0.0". Claves cerradas: pmd_version,title,id,author,description,catalog,inheritance,metadata,extensions. Catalog exige id/version no vacíos; inheritance.mode catalog/none; extensions.pmd reservado. YAML estricto: claves únicas de texto, sin alias, tags explícitos, números no finitos, fechas ISO sin comillas ni claves __proto__/constructor/prototype.
Un H1 raíz, H2–H6 temas; saltos de nivel permitidos en este parser. Listas no crean temas. Directiva :::pmd YAML inmediatamente antes de encabezado (blancos permitidos); claves id,parent,kind,role,style_ref,style_overrides,structure,labels,markers,task,layout,links,extensions. ID explícito patrón ^[A-Za-z0-9][A-Za-z0-9._:-]*$; IDs únicos; auto-ID hash determinista de ruta, títulos NFC y ordinal, no identidad estable al renombrar. parent explícito apunta a ID explícito existente; sin ciclos; raíz sin padre y attached. kind attached/detached/callout/summary. role/style_ref requieren catálogo; style_overrides admite mapping topic y prohíbe literal inherited. :::pmd-note pertenece al tema actual; :::pmd-relationship, :::pmd-boundary y :::pmd-summary son globales, con claves cerradas. Directivas desconocidas, cercas abiertas, contenido anterior a raíz, directiva pendiente sin encabezado: error. Código cercado conserva contenido. structure.type tree_table exige rows no vacías, cells no vacías, IDs explícitos de hijos directos, sin duplicados y cobertura de todos los hijos. No implica soporte de exportación general de estructuras.
## Transporte nativo TT05
exportNativeTreeTablePmd devuelve pmd, markdown, nodes (id/referenceId), diagnostics. PMD conserva binding a archiveSha256/sheetId/rootId/profile y rawTitle/original/descriptive/numbering por tema en extensión nativa. Proyección ref-xm- + 32 hex de SHA-256 de ID; colisión rechazada. Título ATX normaliza espacios y escapa hashes terminales, rawTitle conserva original. Jerarquía profunda usa parent explícito y nivel máximo H6.
native-enumeration.ts reconoce TreeTable nativa normal/toptitle y marcadores por hash de recurso (actual y legado), no por nombre/UUID. Proyección lista con dos espacios por nivel, atributos finales separados por punto y coma, escape de metacaracteres y saltos LF mediante br. Solo numeral-arabic con tiered boolean opcional y sin otras claves se mapea automáticamente; demás patrones quedan opacos con diagnóstico. Marcador original + contador mapeado conserva título y proyecta prefijo literal; conflicto de doble prefijo se diagnostica. Marcadores descriptivos proyectan role=descriptor, raíz toptitle role=heading cuando no descriptiva.
editNativeTreeTablePmd y restoreNativeTreeTablePmd: solo título y asignación del marcador original; preservan fuente, identidades, jerarquía, orden y numeración; rechazan cambios de metadatos/propiedades opacas, contenido, notas, globales, topología, títulos ricos no soportados, ambigüedad y nuevos diagnósticos. LF editable preservado por editedTitle; no afirmar restauración de todos los atributos compactos. Relectura verifica resultado.
## Evidencia y sincronización
Código: src/pmd/syntax.ts (blob 4a684ec8cd9757f777e63f28e54129e7f8ced8ea), native-treetable-pmd.ts (41fc13d40b727c877bb8b36326d1f57aa4097e45), native-enumeration.ts (12198a2b6c966bc5c10b61a6f5b3badc68c99e3d). Test test/native-treetable-pmd.test.ts cubre exportación válida, identidad, bytes sin edición, título/marcador, LF, rechazo de fuente/topología/opacidad/título rico. No se ejecutó aquí. Astro posee el catálogo y render de su perfil compacto; el puente limita operaciones, no duplica códec. Contrato compacto se documenta en Astro docs/pmd-treetable-implemented.md. Cambiar pin exige revisar ambos contratos, pruebas cruzadas y registrar commit de código/documentación; nunca tomar main como sustituto del pin. Esta especificación documenta alcance implementado de los módulos inspeccionados; pendiente completar inventario del parser semántico, catálogo y pruebas no inspeccionadas. Mantener docs/grammar.md y docs/pmd-convergent.md como contratos de sus respectivos perfiles, no borrarlos.

## Pipeline convergente comprobado (PMD-AI-02B)
La API portable core-api.ts exporta parsePmdDraft, parsePmdConvergent y validatePmdConvergentCandidate. draft.ts ejecuta syntax → content → annotations → catalog → document → effectiveStyles. candidate-builder.ts conserva fuente exacta y SHA-256, catálogo y trazas; convergent.ts valida estructura y compara campos normalizados, falla ante gaps. candidate-validation.ts utiliza Ajv2020 con coerceTypes/removeAdditional/useDefaults desactivados, comprueba identidad global, referencias, recursos imagen y usos, pertenencia TreeTable, rangos de grupos y reproduce cascada default → structural_rule → first_child → semantic_rule → explicit_style → local_override; set/reset, procedencia y valores. La validación convergente no demuestra fidelidad BOE ni equivalencia visual Desktop. Reutilizar estos contratos, no duplicar IR. Evidencia: src/pmd/draft.ts b707d067, convergent.ts 787fca08, candidate-builder.ts 420618ce, candidate-validation.ts 92fd4a0d, catalog.ts 00da41d7, content.ts e4c00f66, style-resolution.ts 1bbc8f84. Ver docs/pmd-convergent.md para esquema y alcance. CI de la revisión documental anterior 48625631597 success; nuevo HEAD pendiente.


## PMD-AI-02D — reglas normativas de anotación, referencias y estilos

Baseline normativo de comportamiento: da322a39c85a583df1020c8d2f07d68e88767965. La matriz distingue aceptación del parser, conformidad del candidato y capacidad de exportación. Los ejemplos sintéticos siguientes se derivan de lectura de código; los casos identificados como prueba existente tienen evidencia en los tests citados. No se afirma que los ejemplos nuevos hayan sido ejecutados.

### Anotaciones y referencias

- `labels`: lista de cadenas; `markers`: lista de mappings con solo id opcional, group (cadena no vacía) y value (cadena, número o booleano). Los identificadores explícitos siguen la gramática de IDs de tema; los generados derivan de SHA-256 de tema, ordinal y payload. No son identidad persistente ante edición.
- `task`: mapping cerrado a status, progress, assignee, start_date, due_date. Status y assignee: texto o null, sin enumeración de estados impuesta por este módulo. Progress: entero 0..100 o null. Fechas: cadena ISO YYYY-MM-DD entre comillas, fecha real del calendario, año distinto de 0000, o null. No se garantiza orden cronológico start/due.
- `links`: lista de mappings id opcional, kind, target, title opcional; kind web/topic/file/internal; target texto no vacío; title texto o null. Para kind topic debe existir el ID objetivo; no inferir comprobación de accesibilidad de URI externa.
- En contenido y notas, enlaces Markdown reales `[texto](topic:id)` y referencias Markdown resueltas se cotejan con IDs existentes. Texto semejante a un enlace dentro de código literal no se interpreta. Los recursos de imagen usan identidad basada en URI; conservar referencia no equivale a incrustar archivo.
- Las relaciones globales exigen id/source/target; boundaries y summaries exigen id/topics. Referencias no vacías, sin duplicados, a IDs explícitos de temas existentes. title/style/extensions son las otras claves admitidas sintácticamente. La fase convergente aplica restricciones adicionales de grupo. No deducir render nativo de la aceptación.
- Identidad global: registrar documento, temas, entidades globales, recursos y anotaciones; rechazar colisiones (PMD_DUPLICATE_ID).

### Catálogo y estilos

El catálogo por defecto es spec/legacy/python-style-catalog.json. Su identidad declarada debe coincidir con catalog_id y catalog_version del catálogo suministrado. Roles y estilos son listas de identificadores únicos no vacíos; applies_to, si aparece, debe incluir topic. Un role.style_ref no nulo debe existir. Un tema con role/style_ref requiere catálogo y referencias conocidas.

style_overrides solo admite grupo topic (mapping). El literal inherited está prohibido recursivamente. Para xmind-md.study 1.0.0, las propiedades se cotejan con topicProperties del esquema de catálogo; para otros catálogos se valida forma/tipos según defaults y estilos. Sin catálogo no debe prometerse la misma validación de propiedades. Null en una propiedad expresa reset, no ausencia. El reset vuelve al default conocido no nulo o elimina el valor, conservando procedencia; un reset de grupo se expande a rutas conocidas. No usar cadenas "null" para reset.

Cascada implementada: default → structural_rule → first_child → semantic_rule → explicit_style → local_override. Las reglas aceptan kind semantic/structural, id único, priority entero, estilo existente y predicados no vacíos limitados a semantic_role, structure_type, relation. Dentro de cada familia solo se consideran las reglas coincidentes de mayor prioridad; conflictos de valores a igual prioridad provocan PMD_STYLE_RESOLUTION. La herencia first_child requiere política habilitada y scopes direct_children/tree_table_row_cells. El estilo resuelto del primer hijo se copia a los demás del grupo (después de defaults y reglas estructurales), antes de las capas propias siguientes. Aunque el catálogo denomina la política missing_only, el código copia los valores del primero incluso sobre valores estructurales ya presentes: documentar el orden efectivo, no prometer semántica distinta. inheritance.mode none desactiva esa herencia, no todas las capas de estilo. El motor conserva trazas y procedencia por propiedad; no garantiza apariencia XMind Desktop.

### Ejemplo documental sintético de autoría (pendiente fixture nuevo)

```markdown
---
pmd_version: "1.0.0"
id: documento
---

# Raíz

:::pmd
id: tema-a
labels: [Estudio]
markers:
  - group: priority
    value: 1
task:
  progress: 50
  due_date: "2027-01-15"
links:
  - kind: topic
    target: tema-b
:::
## Tema A

[Consultar B](topic:tema-b)

:::pmd-note
Nota de ejemplo.
:::

:::pmd
id: tema-b
:::
## Tema B
```

Variantes negativas (aplicar una a la vez): progress: 101, progress: 1.5, due_date: "2027-02-30", due_date sin comillas, target: inexistente en enlace topic, marker.value como mapping, repetir id tema-a. Diagnósticos esperados según capa: PMD_ANNOTATION, PMD_YAML_DATE, PMD_CONTENT_REFERENCE, PMD_DUPLICATE_ID. No imponer estos diagnósticos al perfil compacto, que utiliza otro parser.

### Matriz de conformidad inicial

| ID | Perfil | Regla | Fuente / verificador | Ejemplo o prueba existente | Estado |
|---|---|---|---|---|---|
| D01 | documental | front matter y versión exacta | syntax.ts parsePmdSyntax | pmd-convergent.test.ts rechaza # Root sin metadatos | test existente |
| D02 | documental | un H1; IDs y parent válidos | syntax.ts | segundo H1 o parent inexistente | fuente, fixture pendiente |
| D03 | documental | TreeTable: hijos directos explícitos, cobertura y unicidad | syntax.ts; candidate-validation.ts | pmd-convergent.test.ts modifica rows a [[a,a]] | test existente para candidato |
| D04 | documental | enlaces topic existentes | content.ts; annotations.ts | pmd-convergent.test.ts introduce link missing en candidato | test existente para candidato |
| D05 | documental | etiquetas, marcadores escalares, identidad | annotations.ts projectPmdAnnotations | marker.value mapping / id repetido | fuente, fixture pendiente |
| D06 | documental | tarea cerrada, fechas reales, progress entero | annotations.ts task/date; syntax.ts yaml | ejemplo anterior y variantes negativas | fuente, fixture pendiente |
| D07 | documental | catálogo identidad, tipos y roles | catalog.ts projectPmdStyles | pmd-convergent.test.ts custom catalog y Map inválido | test existente |
| D08 | documental | orden de capas y reset | style-resolution.ts; candidate-validation.ts | pmd-convergent.test.ts font_size 19 y fill.color null | test existente |
| D09 | documental | candidato coherente con fuente exacta y digest | convergent.ts; candidate-validation.ts | pmd-convergent.test.ts muta título y digest | test existente |
| D10 | documental | lista Markdown ordenada puede empezar en cero | content.ts / parser Markdown | pmd-convergent.test.ts start:0 | test existente; no equivale a start compacto |
| N01 | transporte TT05 | binding a archivo y conservación sin edición | native-treetable-pmd.ts | native-treetable-pmd.test.ts exact unedited archive bytes | test existente |
| N02 | transporte TT05 | solo edición acotada de título y marcador original | native-treetable-pmd.ts | native-treetable-pmd.test.ts LF, stale metadata y topology | test existente |
| C01 | compacto | lista anotada y numeración, lectura, plegado | Astro tree-table-model.ts | component-catalog.test.mjs TT05 editorial counters | contrato Astro |
| C02 | compacto | fidelidad legislativa independiente de render | Astro semantic-batch-review.mjs | inspectProposal; perfil de generación estricto pendiente | contrato Astro |

Fuentes adicionales exactas: annotations.ts blob 36913ca58f7040419d508ede2366265d998aa443; catalog.ts 00da41d72562cf70db102d1c3308a1a78e629003; content.ts e4c00f66e4950cbdf4d062d26512190c52575c58; style-resolution.ts 1bbc8f844922931a4fcb51461a495834c4d9c0a2; test/pmd-convergent.test.ts 3b63bff69afc02a3600f610cce6ff60cacfad03d; test/native-treetable-pmd.test.ts e5f5c87c3c9d54caee11f25a8939d5dc30cbbfce. Pendiente completar inventario document.ts, catálogo completo y fixtures específicos, sin alterar el comportamiento. No usar la referencia histórica del artículo 159.

## Normalización y catálogo de referencia (02E)

`document.ts` (0e6e6a4e30be11297b82c66e33db6370c0c368db): un documento y una hoja; título de metadata si es cadena, si no título raíz; ID de documento explícito o hash de ruta normalizada e ID raíz; ID de hoja derivado del documento. Los hijos conservan orden de aparición dentro de su padre efectivo. layout y extensions deben ser mappings; no implican interpretación visual. structure.tree_table se normaliza a treeTable con filas de IDs. Recursos imagen de contenido y notas se deduplican por tema; attachments y audio permanecen vacíos. Relaciones conservan extremos, title y style globales son texto o null, extensions mapping. Boundary/summary conserva orden declarado; nativeRangeStatus contiguous si todos son hermanos no raíz y sus índices ordenados forman intervalo sin huecos, requiresReview en otro caso. No equivale a exportación nativa.

Catálogo fijado: spec/legacy/python-style-catalog.json, blob b0ea090dc6b827661d9399a739052c19606af542, identidad xmind-md.study 1.0.0. 17 roles, 13 estilos, 18 reglas. IDs de roles y estilos recomendados (no intercambiables con role compacto):

| Rol | Estilo recomendado |
|---|---|
| legal.document_title | visual.legal.document-title |
| legal.book | visual.legal.hierarchy |
| legal.part | visual.legal.hierarchy |
| legal.title | visual.legal.hierarchy |
| legal.chapter | visual.legal.hierarchy |
| legal.section | visual.legal.hierarchy |
| legal.article | visual.legal.article |
| legal.paragraph | visual.legal.body |
| legal.definition | visual.legal.definition |
| legal.exception | visual.legal.exception |
| legal.obligation | visual.legal.obligation |
| legal.prohibition | visual.legal.prohibition |
| legal.deadline | visual.legal.deadline |
| legal.reference | visual.legal.reference |
| table.header_cell | visual.table.header-cell |
| table.body_cell | visual.table.body-cell |
| study.note | visual.study.note |

Reglas efectivas: semantic.article (100); semantic.exception (100); semantic.table-header (100); semantic.table-body (100); structural.tree-table-cell (10); semantic.legal-document-title (100); semantic.legal-book (100); semantic.legal-part (100); semantic.legal-title (100); semantic.legal-chapter (100); semantic.legal-section (100); semantic.legal-paragraph (100); semantic.legal-definition (100); semantic.legal-obligation (100); semantic.legal-prohibition (100); semantic.legal-deadline (100); semantic.legal-reference (100); semantic.study-note (100). Defaults y valores visuales se consultan en el JSON fijado; no duplicar el catálogo como otra fuente normativa. El texto descriptivo histórico del catálogo no sustituye al resolutor PMD actual.


## XM-BASELINE-01 — objetivo de convergencia aceptado (2026-12-12)
Referencia externa: AstroXmind PR #215, merge d8ef2abb2e6720ee89c20ebe5b976a1d12f24f9c, aceptación Art157 XMind Color 8/8 (AstroXmind 583a0144b11aae8634c58eee8ff0375d4f787b67); Chromium default/contrast/color 3/3. Contrato objetivo: conservar PMD seleccionado, identidad y hash, jerarquía, títulos y LF, numeración original estructural invisible, editorial y semántica descriptiva; trasladar propiedades visuales efectivas suministradas por consumidor, sin imponer perfil, textura ni transformación de títulos. Fondo exterior de mapas nuevos AstroXmind negro #000000, no recolorear documentos existentes. Mantener compatibilidad con marcadores históricos. El escritor descriptivo actual aún impone profile y modifica títulos; el laboratorio compensa esta alteración. Migrar a API compartida portable sin DOM con regresión de conservación de estilos y recursos, sin romper consumidores existentes. Este apartado establece objetivo, no capacidad ya implementada. No cambiar pin AstroXmind 0a9b5ec5e495a1da5f8539da6e59ff9823c359be hasta equivalencia, CI Linux/Windows y seguridad, y comprobar persistencia nativa. No publicar paquetes ni regenerar corpus por este hito.
