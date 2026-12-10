# XM-PMD-01 · Requisitos del conversor XMind ↔ PMD v0.1

Fecha: 2026-12-01. Tarea 3.2.4. Especificación propuesta, no implementación ni certificación.
Bases: [investigación empírica](xmind-native-research.md), [catálogo JSON](xmind-json-property-catalog.md), [identidad y copia](xmind-copy-identity-contract.md), [Matrix](41-matrix-pmd.md). Los requisitos de identidad y Matrix se mantienen; no se redefine unilateralmente la sintaxis PMD existente.

## 1. Objetivo y alcance
Conversión bidireccional de archivos XMind modernos con content.json hacia PMD y vuelta, con preservación de información nativa, edición controlada y representación web. XMind 27.01.05089 en Windows es la versión de referencia observada. XML legado, otros clientes y versiones quedan sin certificar. El códec no ejecuta procedimientos ni escribe el catálogo de conocimiento por defecto.

Distinguir tres garantías:
- Transporte íntegro: conservar entradas y bytes originales; exportación sin edición puede devolver el ZIP original.
- Reversibilidad estructural: igualdad de valores JSON tipados, orden de arrays, identidad, referencias y bytes de recursos; empaquetado puede cambiar. Diferencias de revisión o serialización solo mediante lista explícita de normalizaciones comprobadas.
- Fidelidad visual: aceptación separada en Desktop y wiki, considerando tema, herencia, fuentes y geometría. No prometer igualdad pixel a pixel ni inferir fidelidad de la igualdad JSON.

## 2. Arquitectura lógica
Archivo nativo → lector ZIP seguro → modelo nativo preservado + inventario → adaptador PMD → edición mediante operaciones tipadas → validador/diff → escritor → archivo nativo. Renderizador wiki y motor de reglas consumen proyecciones; no son fuentes de verdad paralelas. El motor de reglas solo cambia el modelo mediante transacción autorizada.
Para primera entrega Matrix: conservar el rootTopic completo de la Matrix, metadatos de hoja y recursos en transporte JSON versionado según MATRIX-01. Generalizar después a todas las hojas y entradas del contenedor. La ubicación física de los datos opacos (bloque o sidecar) se decidirá tras comprobar el PMD real; no duplicar campos editables sin política inequívoca de sincronización.

## 3. Requisitos verificables
Prioridad P0: condición necesaria para habilitar escritura fiel en el alcance declarado. P1: extensión posterior; mientras no exista soporte, preservar o bloquear operaciones que puedan perder datos. Los identificadores son estables para trazabilidad.

| ID | Prioridad | Requisito | Aceptación propuesta |
|---|---|---|---|
| CV-01 | P0 | Abrir ZIP sin alterar el original; inventariar entradas, tamaños y SHA-256 | Original intacto; archivo inválido produce error explícito |
| CV-02 | P0 | Leer content.json con todas sus hojas y raíz de cada hoja | Cantidad, IDs y orden iguales |
| CV-03 | P0 | Preservar entradas auxiliares, manifest.json, metadata.json y recursos desconocidos cuando existan | Inventario y hashes iguales salvo cambio autorizado; esquema de auxiliares aún por investigar |
| CV-04 | P0 | Conservar tipos JSON, campos ausentes, null, strings vacíos, números y arrays | Comparación profunda sensible a tipos y orden; sin coerción |
| CV-05 | P0 | Conservar children.attached, otros hijos y structureClass sin aplanar | Jerarquía y orden exactos; categorías desconocidas opacas |
| CV-06 | P0 | Conservar identidad nativa, separar identidad semántica y aplicar XM-ID-01 solo en operaciones explícitas | ID-01–14 según contrato |
| CV-07 | P0 | Preservar notas, títulos, labels y metadatos de origen; no interpretar notas como permiso de sobrescritura | Texto íntegro, incluso en copias |
| CV-08 | P0 | Preservar relaciones y extremos; remapear según operación tipada | Ambos extremos válidos; omisión informada en copia parcial |
| CV-09 | P0 | Preservar Summary, nodo especial y topicId; Boundary y rangos | IDs, miembros y rango exactos en transporte; cambios de ámbito informados |
| CV-10 | P0 | Preservar markerId, grupos, definiciones y recursos gráficos | Referencias resolubles; colisiones informadas |
| CV-11 | P0 | Preservar image.src, bytes, dimensiones explícitas o ausencia | Hash y propiedades iguales; recurso compartido no eliminado |
| CV-12 | P0 | Conservar style.properties, theme, IDs de estilo y valores literales | Diferencias solo autorizadas; sin materializar estilos heredados |
| CV-13 | P0 | Conservar Matrix nativa anidada, definición de columnas, leading-column, filas, celdas y labels | 9 filas/18 celdas del caso AX.PROCESSORS intactas; cuatro matrices privadas verificadas antes de certificar |
| CV-14 | P0 | Resolver columnas por labels, no índice; validar nombres ambiguos, celdas ausentes o múltiples | Reordenar declaración no cambia valores; errores no autocorregidos |
| CV-15 | P0 | Preservar extensiones y campos no reconocidos; bloquear edición con dependencias opacas afectadas | No descartar información ni reemplazar IDs globalmente |
| CV-16 | P0 | Modelo PMD versionado y proyección derivada, sin dos fuentes de verdad | Cambiar título editable afecta solo propiedad correspondiente; opacos intactos |
| CV-17 | P0 | Validación estructural y semántica separadas | Documento nativo transportable puede no cumplir reglas de convocatoria; errores diferenciados |
| CV-18 | P0 | Exportación determinista en modelo, idempotencia de operaciones, escritura recuperable | Dos conversiones sin edición equivalentes; reintento sin duplicados |
| CV-19 | P0 | Diferencias explícitas, previsualización, revisión base y aceptación de cambios de catálogo | Simulación no escribe; conflicto concurrente impide sobrescritura |
| CV-20 | P0 | Abrir y guardar en Desktop archivo exportado | Sin reparación ni pérdida de elementos; relectura y comparación |
| CV-21 | P1 | Renderizar Matrix accesible y fiel, distinta de TreeTable | Encabezados, columna principal visual primero, colores, textos y marcadores; aceptación manual |
| CV-22 | P1 | Editar jerarquía, títulos, tipos y formato desde PMD y XMind | Diff localizado y reversibilidad de cada operación habilitada |
| CV-23 | P1 | Reconciliar catálogo con base de exportación, alcance parcial y conocimiento compartido | Tres vías; preservar referencias y no borrar por mera ausencia |
| CV-24 | P1 | Configuración declarativa de clases y reglas; marcadores semánticos prioritarios sobre apariencia | Prioridad explícita, empate incompatible detectado; validación sin inferencias IA |
| CV-25 | P1 | Procedimientos versionados y política keep/consume por marcador | Desactivados no ejecutables; consumo solo tras éxito; trazabilidad y repetición idempotente |
| CV-26 | P0 | Tratar ZIP, SVG, rutas y texto como datos no confiables | Rechazo de rutas externas/traversal, entradas duplicadas ambiguas, límites configurables de tamaño y expansión; renderizado sin ejecución activa |
| CV-27 | P0 | Informes trazables sin publicar datos privados | ID de operación, versión de códec, hashes, alcance, diferencias y errores; fixtures sintéticos públicos |
| CV-28 | P1 | Compatibilidad versionada y capacidades declaradas | Advertencia sobre versión no probada; transporte opaco o bloqueo, no garantía falsa |

P0/P1 no cambia el orden acordado MATRIX-01 → MATRIX-02 → MATRIX-03: P0 se aplica al alcance de cada entrega; no habilitar escritura general antes de superar sus requisitos aplicables.

## 4. Contrato de validación y errores
Niveles propuestos: FATAL (lectura/escritura imposible o insegura), CONFLICT (requiere decisión y bloquea cambios afectados), WARNING (preservación posible con reserva), INFO (cambio previsto). Cada diagnóstico incluye código, ruta JSON, identidad contextual, operación y motivo; sin credenciales. Modo estricto por defecto para edición. Modo transporte permite preservar datos desconocidos sin interpretarlos, nunca reparar automáticamente ni declarar soporte visual. No confundir error de configuración editorial con error de formato nativo.

Comprobar unicidad en ámbito pertinente, resolución de referencias tipadas, intervalos inclusivos válidos, correspondencia Summary/topicId, esquema Matrix, recursos y hashes. No rechazar indiscriminadamente campos desconocidos o variantes válidas de XMind por una lista empírica incompleta. Si JSON contiene claves duplicadas que impedirían una lectura fiel, bloquear edición y conservar original.

## 5. Trazabilidad de pruebas
| Grupo | Evidencia previa | Regresión propuesta | Requisitos |
|---|---|---|---|
| RT-01 | Rama de 55 nodos y notas copiadas | Importar/exportar y copiar por separado; validar identidad | CV-04–07 |
| RT-02 | Relaciones completa y parcial | Remapear extremos y probar importación parcial no destructiva | CV-06,08,19 |
| RT-03 | Summary/Boundary copia y reordenación | Comparar miembros y rangos; probar conflicto no contiguo | CV-09 |
| RT-04 | JPG local, sustitución SVG, dimensiones | Hash, referencias, ausencia vs dimensión, recurso compartido | CV-03,10–11 |
| RT-05 | Estilo raíz, 21 propiedades; estilos de celdas | Preservar tipo literal, tema e herencia; comparación Desktop | CV-12,20–21 |
| RT-06 | Matrix completa/parcial, reordenación de columnas | Esquema, labels, leading-column; ambigüedades | CV-13–14,21 |
| RT-07 | Sin evidencia de round-trip completo | Entradas opacas, múltiples hojas, ZIP original, manifest/metadata | CV-01–05,15–16,18 |
| RT-08 | Contrato XM-ID-01 | ID-01–14, diff, reintento, conflictos y alcance | CV-06,19,23 |
| RT-09 | Configuraciones prototipo | Validación de selectores, clases, prioridades y consumo | CV-17,24–25 |
| RT-10 | Sin prueba de seguridad del códec | ZIP hostil sintético, claves duplicadas, SVG activo, rutas y límites | CV-26–28 |

Todas las regresiones de implementación están pendientes. Los experimentos Desktop no equivalen a ejecución de estos tests.

## 6. Puertas de entrega
G0: revisar PMD real y repositorios conversores antes de fijar sintaxis o lenguaje; inventariar archivos auxiliares y acordar alcance.
G1 / MATRIX-01: fixture sintético, códec de Matrix, asociación por labels, propiedades opacas y diagnósticos; pruebas automáticas.
G2 / MATRIX-02: proyección wiki accesible y aceptación visual de reglas de formato, sin alterar TreeTable.
G3 / MATRIX-03: ida y vuelta de cuatro matrices, apertura/guardado Desktop, diferencias y recursos cotejados.
G4: ampliar a documento completo, relaciones, agrupaciones, estilos y empaquetado; probar RT-01–08 y seguridad.
G5: motor de reglas/procedimientos, configuración versionada, simulación y aceptación; luego integración de convocatoria y catálogo con reconciliación XM-ID-01.
No habilitar escritura del catálogo aceptado hasta superar sus puertas. DOCX RAW permanece aplazado, no eliminado. No imponer migración ni publicar material privado.

## 7. Decisiones abiertas
Sintaxis definitiva y ubicación de datos nativos en PMD, lenguaje/runtime y reparto entre repositorios, políticas REUSE/FORK y agrupaciones, resolución de estilos y marcadores, dimensiones de Matrix, formatos/versiones adicionales, límites cuantitativos de seguridad y rendimiento. No se presupone que cualquier extensión pueda editarse sin pérdida. No se promete fidelidad visual ni reversibilidad completa sin evidencia.

Siguiente tarea documental 3.2.5: registro de limitaciones, riesgos y pruebas pendientes priorizados.
