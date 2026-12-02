# XM-ID-01 · Contrato de copia e identidad v0.1

Fecha: 2026-12-01. Estado: propuesta normativa para implementación, tarea 3.2.3. Fuentes: [investigación empírica](xmind-native-research.md), [catálogo JSON](xmind-json-property-catalog.md), [contrato Matrix](41-matrix-pmd.md). No es especificación oficial de XMind ni implementación probada.

## 1. Identidades

| Identidad | Función | Política propuesta |
|---|---|---|
| knowledgeId | Concepto reutilizable | Permanente; compartir o bifurcar explícitamente |
| appearanceId | Aparición en una estructura editorial | Permanente al mover; nueva al copiar |
| documentId | Documento asociado | Compartir o independizar según política editorial |
| nativeId | ID opaco del objeto XMind | Preservar al transportar; generar para objetos nuevos |
| Código estructural vigente | Jerarquía y orden | Recalculable |
| originalCode / originalAlias | Procedencia | Conservar; no usar como clave única |

Los nombres son conceptuales; adaptar al esquema canónico existente sin migración unilateral. Los IDs de hoja, tópico, Summary, Boundary, relación, estilo y marcador tienen roles diferentes. Resolver referencias nativas en contexto de documento, hoja y tipo. No asumir UUID ni sustituir indiscriminadamente campos llamados id. revisionId es metadato de revisión. Los recursos binarios se identifican por hash de contenido. El título, profundidad y posición no son identidad permanente.

## 2. Operaciones y evidencia

| Operación | Evidencia nativa | Regla AstroXmind propuesta |
|---|---|---|
| Guardar / Guardar como | Copia completa preservó IDs de hoja, raíz, relación y extremos; algunos IDs de estilo cambiaron | Revisión o transporte, no alta masiva |
| Importar/reexportar | Round-trip pendiente | Mantener IDs; no generarlos por cada importación |
| Renombrar/mover/reordenar | Reordenaciones de agrupaciones y Matrix observadas; movimiento general pendiente | Mantener identidad, recalcular código y referencias posicionales |
| Copiar rama | 55/55 IDs nuevos; notas y marcadores conservados | Nuevos appearanceId y nativeId; resolver reutilización de knowledgeId/documentId |
| Copiar Matrix completa | 28/28 IDs nuevos; filas, celdas, labels conservados | Remapear objetos estructurales; mantener esquema |
| Copiar filas aisladas | Ramas convencionales etiquetadas | No inferir tabla automáticamente |
| Copiar estilo | 21 propiedades explícitas en raíz; herencia visual | No cambiar identidades ni materializar estilos recursivamente |
| Eliminar aparición | No probado como operación nativa general | Quitar pertenencia; preservar conocimiento/documento referenciado |

### Modos de operación propuestos
- REUSE: nueva aparición del mismo conocimiento. Compartir documento solo según política editorial, mostrando efectos antes de confirmar.
- FORK: nueva aparición y conocimiento independiente; documento independiente si procede; registrar procedencia.
- TRANSPORT: exportación/importación o duplicado de respaldo sin alta en catálogo.
- MOVE: misma aparición, cambio de padre/orden/convocatoria autorizado.

No inferir modo por similitud textual, título o ID nativo nuevo.

## 3. Reconciliación de importación

Usar instantánea base de exportación, catálogo actual y archivo editado. Registrar correspondencias documento/hoja/tópico nativo con appearanceId y revisión base. Las notas con appearanceId, documentId y originalCode son evidencia de procedencia, no autorización de sobrescritura: XMind las duplica literalmente al copiar ramas.

1. Correspondencia inequívoca con base y sin duplicados: proponer actualización de la misma aparición.
2. Nuevo nativeId sin metadatos de origen: proponer alta; asignar IDs al aceptar.
3. Nuevo nativeId con appearanceId de origen duplicado: candidato a copia; conservar original y proponer REUSE/FORK.
4. Metadatos contradictorios, desaparición del origen o varios candidatos a una aparición: conflicto; no decidir automáticamente.
5. Nodo ausente: candidato a eliminación solo dentro del alcance completo declarado y autorizado. Ausencia parcial no significa borrar.
6. Cambios concurrentes incompatibles: conflicto de tres vías; no sobrescribir silenciosamente.

El hash del ZIP identifica una versión física, no el documento semántico. Usar revisión y hash para trazabilidad, no como identidad del conocimiento.

## 4. Algoritmo de copia y remapeo

A. Inventariar selección, descendientes y dependencias conocidas. Congelar instantánea; clasificar operación y validar alcance y unicidad.
B. Reservar IDs nuevos solo para objetos nuevos. Construir mapa de origen a destino por documento, hoja y tipo, separado del mapa semántico. Persistir reservas por operationId antes de aplicar; reutilizarlas al reintentar.
C. Clonar y reescribir exclusivamente referencias tipadas conocidas. Mantener campos opacos; si pueden contener referencias afectadas que no se pueden resolver, advertir y bloquear la copia de alta fidelidad.
D. Reconstruir relaciones, agrupaciones, dependencias de recursos y Matrix.
E. Validar, calcular diff, mostrar altas, cambios, eliminaciones propuestas y conflictos. Aplicar solo con aceptación y revisión base vigente. Escritura atómica lógica y registro recuperable; no prometer atomicidad distribuida entre repositorios.

### Relaciones
Colección de hoja relationships. Si ambos extremos se copian, generar nuevo ID de relación y remapear end1Id/end2Id. Si solo uno se copia, omitir la relación en la copia y notificarlo (observado). Si ninguno se copia, no copiar relación. En movimiento o importación parcial no aplicar esa omisión a relaciones preexistentes: resolver alcance o marcar conflicto. No dejar extremos huérfanos.

### Summary y Boundary
Interpretar range como intervalo inclusivo de children.attached, base cero en muestras. Obtener miembros por identidad antes de modificar orden. Si se copian todos y son hermanos contiguos, crear descriptor nuevo y calcular rango destino. Summary exige copiar children.summary y remapear topicId; Boundary mantiene title en descriptor. Ejemplo observado: (3,4) a (4,5), con IDs nuevos. Si falta un miembro o no son contiguos, comportamiento nativo no suficientemente probado: conflicto u omisión explícita, nunca ampliar por defecto.
En reordenación nativa se observó (4,5) a (3,5) al intercalar un hermano, conservando IDs. Propuesta segura AstroXmind: informar del cambio de miembros y exigir aceptación; modo nativo de intervalo continuo configurable tras aprobación. Política final pendiente.

### Matrix
Conservar structureClass org.xmind.ui.spreadsheet y extensión del proveedor. Remapear raíz, filas y celdas como tópicos. Las labels identifican columnas nominalmente, no son IDs de tópicos: no sustituirlas por el mapa de IDs. Mantener orden declarado y leading-column (visual primero en muestra). Validar columnas duplicadas, labels ambiguas y celdas faltantes según contrato Matrix. No transformar filas parciales en tabla automáticamente.

### Marcadores, estilos y recursos
Conservar markerId cuando definición y recurso coinciden. Si el destino contiene colisión con definición distinta, detener y resolver catálogo. No usar coincidencia de nombre/color como identidad. No regenerar marcadores por cada copia. Mantener style.properties y tipos literales; distinguir identidad de estilo de tópico y herencia efectiva. No reemplazar globalmente IDs en theme o extensiones.
Preservar image.src, bytes, dimensiones explícitas y tipo. Deduplicar por SHA-256 verificado; conservar referencias y dependencias de manifiesto. No borrar recursos compartidos. SVG, geometría y otros casos no probados requieren validación separada.

## 5. Informe de operación

Formato lógico propuesto: operationId, mode, sourceRevision, destinationRevision, scope, nativeMapping, semanticMapping, created, updated, detached, omittedRelations, changedGroupingMembership, resourceActions, conflicts, warnings, status. No almacenar credenciales ni datos privados en informes públicos. El modo de simulación no escribe catálogo; la aceptación registra plan y revisión. Una repetición de la misma operación no genera duplicados; una nueva copia intencional tiene otro operationId.

## 6. Pruebas de aceptación pendientes de implementación

| ID | Caso | Resultado esperado |
|---|---|---|
| ID-01 | Guardar/reimportar sin cambios | Sin altas ni cambios de identidad semántica |
| ID-02 | Copiar rama con notas de origen | Nueva aparición; original intacto; decisión REUSE/FORK |
| ID-03 | Mover/renombrar | Misma identidad; código actualizado |
| ID-04 | Copiar relación con ambos extremos | Nuevo descriptor y extremos válidos |
| ID-05 | Copiar un extremo | Omisión informada; origen intacto |
| ID-06 | Copiar Summary/Boundary completos | Nuevos IDs y rango correcto |
| ID-07 | Intercalar hermano | Diff de miembros y aceptación conforme a política |
| ID-08 | Copiar Matrix completa/parcial | Esquema conservado o ramas etiquetadas |
| ID-09 | Colisión de marcadores/recursos | Conflicto sin corrupción |
| ID-10 | Reintento de operationId | Sin duplicados |
| ID-11 | Importación parcial y eliminación | No borrar fuera de alcance ni conocimiento compartido |
| ID-12 | Edición concurrente | Conflicto de tres vías |
| ID-13 | Campo opaco con referencia potencial | Preservación y bloqueo si no se garantiza integridad |
| ID-14 | Dos nodos con mismo título | Resolución por identidad, no texto |

Los experimentos nativos respaldan parte de estos casos; ninguna prueba de implementación del contrato se declara ejecutada aquí.

## 7. Límites y decisiones pendientes

Aprobación definitiva de política REUSE/FORK y propiedad de documentos, alcance de movimientos entre convocatorias, agrupaciones incompletas/no contiguas, estilo y geometría explícitos, extensiones desconocidas, esquema final PMD y fixtures sintéticos. No modificar catálogo aceptado ni archivos privados en esta tarea documental. Siguiente 3.2.4: requisitos generales del conversor y trazabilidad de pruebas.
