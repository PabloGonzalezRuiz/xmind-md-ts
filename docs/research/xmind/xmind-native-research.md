# Laboratorio de interoperabilidad XMind — referencia técnica consolidada

Fecha: 2026-12-01. Entorno: XMind Desktop 27.01.05089, Windows. Investigación empírica, no especificación oficial. Alcance: campaña XM-COPY-01, recursos gráficos, marcadores y Matrix. La consolidación vuelve a consultar los archivos de prueba disponibles; el registro histórico se conserva en Git. No extrapolar a otras versiones sin repetir pruebas.

## Índice
- [Limitaciones, riesgos y pruebas pendientes](xmind-research-limitations.md)
- [Requisitos del conversor XMind ↔ PMD](xmind-pmd-converter-requirements.md)
- [Contrato de copia e identidad XM-ID-01](xmind-copy-identity-contract.md)
- [Catálogo empírico de propiedades JSON](xmind-json-property-catalog.md)
- [Resumen de resultados](#resumen-de-resultados)
- [Copia, identidad y estilos](#xm-copy-01)
- [Marcadores](#marcadores-personalizados)
- [Imágenes](#xm-image-01)
- [Relaciones](#xm-rel-01--relaciones-26ab)
- [Summary](#xm-summary-01--summary-nativo-26d)
- [Boundary](#xm-boundary-01--boundary-nativo-26e1)
- [Matrix](#xm-matrix-01)
- [Reglas derivadas y límites](#reglas-derivadas-y-límites)
- [Estado de la campaña](#estado-de-la-campaña)
- [Protocolo reproducible](#protocolo-reproducible)

## Resumen de resultados

| Elemento | Copia a otro mapa | Edición/reordenación |
|---|---|---|
| Rama convencional | 55/55 nodos, contenidos y orden conservados; 55 IDs nuevos | No extrapolar a movimientos |
| Marcadores y notas | Referencias y contenido conservados | Identidad de negocio incluida en notas requiere tratamiento propio |
| Estilo | Heredado se adapta al destino; copia de estilo fija 21 propiedades en la raíz | Descendientes pueden heredar visualmente sin cambiar su JSON |
| JPG | Recurso, hash y dimensiones explícitas conservados | Sustitución por SVG y redimensionamiento comprobados |
| Relación | Ambos extremos: remapeo; un extremo: omisión | Geometría explícita no probada |
| Summary | Ambos miembros sin padre: reconstrucción | Intercalar hermano amplía intervalo |
| Boundary | Ambos miembros sin padre: reconstrucción | Intercalar hermano amplía intervalo |
| Matrix | Completa: estructura conservada; filas aisladas: ramas etiquetadas | Orden de columnas independiente del orden de celdas; estilos por nodo |

## XM-COPY-01
Método: abrir dos documentos independientes, seleccionar una rama de 55 nodos, copiar y pegar en el nodo central del destino, guardar y comparar los archivos nativos.
| Propiedad | Resultado registrado |
|---|---|
| Jerarquía, títulos y orden | 55/55 conservados |
| Identificadores nativos | 0/55 conservados; regenerados |
| Marcadores personalizados | 55/55 conservados |
| Notas e identificadores AstroXmind contenidos en ellas | 55/55 conservados |
| Estilos heredados | Adaptación al tema de destino (rojo a azul en la raíz de la rama) |

### Copiar estilo
Seleccionar nodo origen, Ctrl+Alt+C; seleccionar nodo destino, Ctrl+Alt+V; guardar y comparar. El nodo seleccionado recuperó el estilo; los 54 descendientes no cambiaron en sus propiedades almacenadas, aunque visualmente heredaron el nuevo color. La auditoría registró 21 propiedades explícitas en destino. IDs, notas y marcadores permanecieron intactos.
Implicación: distinguir identidad del concepto, identidad de aparición e ID nativo. No asumir que pegar estilo aplica formato recursivo. Resolver herencia y estilos explícitos por separado.

## Marcadores personalizados

Los paquetes XRB examinados son ZIP con markerSheet.xml y recursos PNG: GWResourceBundle.xrb contiene 35 PNG; AstroXmindResourceBundle-v0.2.xrb contiene 29 PNG. La copia de ramas y de Matrix conserva los markerId de las muestras. La biblioteca XMind y el significado de negocio de los marcadores son capas diferentes; no identificar una clase de negocio por color o por posición. Los marcadores de configuración y las reglas de consumo pertenecen al contrato AstroXmind, no al formato nativo. La exclusividad de grupos personalizados no se considera requisito ni se certifica aquí.

## XM-IMAGE-01
Método: insertar JPG local, guardar, copiar nodo a otro documento y comparar recurso y metadatos. Después sustituir por ilustración predefinida y guardar; realizar redimensionamiento en una copia.
- JPG de prueba: 979 × 685 píxeles, 67.437 bytes. Copia binaria idéntica, misma huella SHA-256, referencia y asociación al nodo; ID nativo regenerado.
- En las muestras, los recursos se almacenan en resources/ con nombre basado en SHA-256; image.src contiene la referencia xap:resources/...
- Sustitución por ilustración SVG de 15.154 bytes: mismo nodo y marcadores, referencia nueva y recurso JPG anterior eliminado al guardar en esa muestra. No demuestra que se elimine un recurso aún utilizado por otros nodos.
- Redimensionamiento manual del JPG: image.width = 129.0868002609784 e image.height = 90.32120345124639; proporción conservada. La imagen sin ajuste no tenía dimensiones explícitas.
- Verificación adicional durante la consolidación: AX.RELATION.TEST.xmind y AX.RELATION.COPY.V2.xmind conservan exactamente image.src, width, height y SHA-256 del JPG redimensionado. Pendiente únicamente la copia de SVG y otros casos gráficos no probados.
Implicación: conservar bytes, tipo, referencia, dimensiones opcionales; deduplicar por contenido y no eliminar recursos todavía referenciados.

## XM-REL-01 — Relaciones (2.6.A/B)
XMind Desktop 27.01.05089, muestras del 01-12-2026. Comparación directa de content.json y comprobación ZIP de AX.RELATION.TEST, AX.RELATION.COPY y AX.RELATION.COPY.V2. Cada hoja contiene 60 nodos. La relación se almacena en la colección de hoja `relationships`, con `id`, `end1Id`, `end2Id`, `title`; no hay geometría ni estilo explícitos en esta muestra. Guardar una copia completa conserva IDs de hoja, raíz, relación y extremos. Copiar la rama completa a un mapa nuevo regenera todos esos IDs, mantiene REL.TEST y resuelve ambos extremos a los nodos correctos. Requisito del conversor: remapear referencias a partir del mapa de IDs de la operación, sin perder relaciones internas. La prueba de un solo extremo se documenta a continuación.


### XM-REL-01 · 2.6.C — Copia parcial
Inspección directa de AX.RELATION.PARTIAL.xmind: ZIP íntegro; una hoja con raíz, cuatro temas predeterminados y el nodo copiado La Corona. (ID a67580c0-a03e-4e8c-9ce6-cfb2ad800f65). Conserva marcador y nota de identidad de origen. La propiedad de hoja `relationships` está ausente: REL.TEST no se conserva al copiar únicamente un extremo. Requisito para copia de ramas: conservar relaciones internas remapeando ambos extremos; omitir relaciones externas incompletas. No extrapolar a operaciones de movimiento dentro de una hoja ni a importaciones parciales que deban preservar relaciones preexistentes. 

## XM-SUMMARY-01 — Summary nativo (2.6.D)
Inspección directa de AX.SUMMARY.TEST.xmind (ZIP íntegro, content.json). El padre Tm.01 contiene cinco hijos attached y `summaries: [{"id":"f0b4d4d3-536f-4907-ac63-f95436dc2c17","range":"(3,4)","topicId":"6a8c7362-f56c-49fe-8f56-bb6c58a55210"}]`. Los índices 3 y 4 corresponden a La Corona y Funciones constitucionales del Rey, respectivamente (base cero en esta muestra). `children.summary` contiene el nodo con ese topicId y título SUMMARY.TEST. No hay estilo explícito en el descriptor ni en el nodo de resumen. Requisito: preservar descriptor y nodo especial, representar miembros mediante identidades estables y recalcular rango al reordenar; validar contigüidad y no ampliar silenciosamente el ámbito. Las dos operaciones se documentan a continuación. No se certifica todavía round-trip PMD.


### XM-SUMMARY-01 · D.2 — Copia de los miembros sin su padre
AX.SUMMARY.COPY.xmind: ZIP íntegro; el nuevo padre Tema central contiene cuatro temas predeterminados y los dos miembros copiados, en posiciones 4 y 5 (base cero). `summaries` contiene id `459fee4f-50e7-4803-9efc-ad4d24c28750`, range `(4,5)` y topicId `605269df-82ee-4700-a7b4-a6178969a887`, que corresponde a `children.summary` con título SUMMARY.TEST. Frente al descriptor original registrado, ambos IDs son nuevos y el intervalo pasa de `(3,4)` a `(4,5)`. Se conserva visualmente el resumen, incluso sin copiar el padre original. Notas y marcadores presentes en ambos miembros. El usuario observa además intermitencia de Ctrl+C/pegar; el menú contextual puede servir de alternativa, sin diagnóstico causal confirmado.


### XM-SUMMARY-01 · D.3 — Inserción por reordenación
Inspección directa de AX.SUMMARY.REORDER.xmind: ZIP íntegro. `summaries[0]` conserva id `459fee4f-50e7-4803-9efc-ad4d24c28750` y topicId `605269df-82ee-4700-a7b4-a6178969a887`; rango ahora `(3,5)` frente a `(4,5)` registrado en la copia. Hijos attached en orden: Tema principal 1, 2, 3, La Corona, Tema principal 4, Funciones constitucionales del Rey. El nodo intercalado queda incluido visualmente y por intervalo. `children.summary` conserva título SUMMARY.TEST. Comportamiento observado: expansión del intervalo al intercalar un hermano; no extrapolar a todas las operaciones de reordenación. Para AstroXmind distinguir modo de compatibilidad nativa (intervalo continuo) de edición semántica protegida (advertir de cambios de miembros); decisión de política pendiente. D.1–D.3 completadas.

## XM-BOUNDARY-01 — Boundary nativo (2.6.E.1)
Inspección directa de AX.BOUNDARY.TEST.xmind: ZIP íntegro. El rootTopic contiene `boundaries: [{"id":"42ac4121-3b54-46c9-86e3-e5211be64a49","range":"(0,1)","title":"BOUNDARY.TEST"}]`. Los índices 0 y 1 corresponden a Tema principal 1 y 2. A diferencia de Summary, el título reside directamente en el descriptor, sin topicId ni nodo especial asociado en esta muestra. Summary previo conserva rango `(3,5)` e identificadores. No hay estilo explícito en el descriptor Boundary. Reutilizar lógica de intervalos y validación de hermanos, diferenciando representación del título. Ambas operaciones se documentan a continuación. No se certifica todavía round-trip PMD.


### XM-BOUNDARY-01 · E.2 — Copia de miembros sin padre
Comparación directa de AX.BOUNDARY.TEST.xmind y AX.BOUNDARY.COPY.xmind: ambos ZIP íntegros. El nuevo rootTopic (be5bc44f7058bc0b744dabd0b0) tiene seis hijos attached: cuatro predeterminados y los dos copiados. Boundary conserva título BOUNDARY.TEST, cambia id de 42ac4121-3b54-46c9-86e3-e5211be64a49 a 41bde6d3-7171-4e81-a1d0-b84b1fc03ab0 y rango de `(0,1)` a `(4,5)`. Los dos miembros tienen nuevos IDs y el intervalo apunta exclusivamente a ellos, no a los temas predeterminados homónimos. La captura confirma conservación visual. Requisito: remapear por identidad y posición, no por título. 


### XM-BOUNDARY-01 · E.3 — Inserción por reordenación
AX.BOUNDARY.REORDER.xmind: verificación ZIP correcta y lectura directa de content.json. El descriptor conserva id `41bde6d3-7171-4e81-a1d0-b84b1fc03ab0`, título BOUNDARY.TEST y cambia de `(4,5)` (copia registrada) a `(3,5)`. Los hijos en índices 3, 4 y 5 son respectivamente Tema principal 1 (4a6a18c5-80ed-4668-8acd-ecf6240ac245), Tema principal 4 (4738306ca99bad497a95b80df9) y Tema principal 2 (774dfb60-275a-4303-b71e-0d0a314256b6). La captura confirma inclusión del hermano intercalado. Igual que Summary, en esta operación el intervalo continuo se amplía. Fase 2.6 completada según alcance previsto. No implica certificación de todas las operaciones ni round-trip PMD.

## XM-MATRIX-01
Auditoría previa de guardado nativo v0.2: 393/393 IDs, 29/29 recursos de marcadores, 7/7 hojas y 4/4 matrices conservados; títulos, jerarquía, orden, notas y asociación de celdas a columnas sin cambios registrados. Nueve definiciones de estilo modificadas internamente; cotejo detallado pendiente. Esto demuestra persistencia de guardado, no copia de Matrix ni reversibilidad PMD.
Contrato provisional: [Matrix en PMD](41-matrix-pmd.md).

### XM-MATRIX-01 · 3.1.A — Matrix completa como rama
Comparación directa de content.json de TAI.LBR.2025V3 · Directorio.xmind y AX.MATRIX.COPY.xmind, ZIP íntegros. Se copió AX.PROCESSORS (94.Procedimientos), no 92.Reglas de formato. La Matrix queda anidada como rama ordinaria, conserva structureClass `org.xmind.ui.spreadsheet`, extensión de columnas (Procedimiento, Activo, Estado), 9 filas en idéntico orden, 18 celdas con sus labels y títulos, 9 markerId idénticos y nota de esquema. Los 28 IDs de tópicos (raíz + filas + celdas) se regeneran. La propiedad `class: topic` de la raíz original desaparece en destino. La captura confirma representación tabular y marcadores; el color se adapta al tema de destino. Requisito: admitir Matrix en cualquier nodo, no solo raíz de hoja. La copia parcial se documenta a continuación. No se verificó aquí fidelidad de estilos explícitos ni conversión PMD.


### XM-MATRIX-01 · 3.1.B — Copia parcial de filas
Inspección directa de AX.MATRIX.PARTIAL.xmind: ZIP íntegro; raíz `org.xmind.ui.map.clockwise`, cuatro temas predeterminados y dos ramas ART y NUM. Cada rama conserva su marcador y dos hijos attached: título `false` con `labels: ["Activo"]` y título `pending-implementation` con `labels: ["Estado"]`. No hay estructura spreadsheet ni definición de columnas en las ramas copiadas. La captura muestra etiquetas y ramas convencionales. Se conserva el contexto nominal de las celdas, no la Matrix ni el encabezado de la primera columna Procedimiento. Requisito: permitir reconstrucción mediante etiquetas y esquema explícito, sin inferir automáticamente una Matrix de cualquier rama etiquetada. 


### XM-MATRIX-01 · 3.1.C — Reordenación de columnas
Comparación directa de AX.MATRIX.COPY.xmind y AX.MATRIX.REORDER.xmind: ambos ZIP íntegros. La definición `extensions[provider=org.xmind.ui.spreadsheet]` de columnas pasa de leading-column Procedimiento, column Activo, column Estado a column Estado, column Activo, leading-column Procedimiento. Los nueve subárboles de fila (`children`) son exactamente iguales en JSON, con sus 18 celdas, IDs, títulos, labels y marcadores; todas las propiedades de la raíz Matrix salvo extensions son idénticas. La columna principal conserva su tipo leading-column aunque aparezca al final de la definición. Requisito: conservar el orden declarado y el tipo de columna por separado; resolver asociación de celdas por labels, no por índice. La captura posterior de 3.1.D permite distinguir el orden interno del visual.


### XM-MATRIX-01 · 3.1.D — Estilos explícitos y orden visual
AX.MATRIX.STYLES.xmind: ZIP íntegro; inspección directa del content.json. Cuatro nodos con style.properties: ART/Estado `fill-pattern: solid` (sin color explícito svg:fill); NUM/Estado `fo:color: #E32C2DFF`; FMT/Estado `fo:font-weight: 700`; ART (nodo de fila) `fo:text-decoration: line-through underline`. La captura confirma relleno, texto rojo, negrita y decoración. No se verificó un estilo independiente del encabezado de columna. El usuario no pudo modificar anchura; no concluir que XMind no lo admite. La definición de columnas permanece Estado, Activo, leading-column Procedimiento, pero la captura muestra Procedimiento, Estado, Activo: leading-column se presenta a la izquierda en esta muestra independientemente de su posición declarada. Requisito: conservar orden nativo y proyectar columna principal primero, aplicar estilos por nodo y resolver valores heredados; no inventar anchuras. Fase 3.1 completada en alcance básico, con reservas sobre encabezados y dimensiones. Round-trip PMD no ejecutado.

## Reglas derivadas y límites

Estas son consecuencias de diseño, no funcionalidades ya implementadas ni garantías universales de XMind.

1. Separar ID nativo, identidad permanente de conocimiento e identidad de aparición. Copiar no equivale a mover ni a duplicar el documento completo; las notas de origen pueden sobrevivir a una copia con IDs nuevos.
2. Mantener jerarquía ordenada y resolver referencias por identidad, no por título. Remapear ambos extremos de relaciones internas. Omitir relaciones incompletas solo en una operación de copia equivalente a la probada, no borrar relaciones existentes al importar parcialmente.
3. Summary y Boundary comparten rangos inclusivos de hermanos, base cero en las muestras. Conservar descriptor y, para Summary, el nodo especial. La ampliación nativa observada no autoriza ampliar silenciosamente el ámbito en una edición semántica protegida: política de usuario pendiente.
4. Preservar recursos binarios por hash y referencias, dimensiones opcionales y tipos de archivo. No eliminar recursos todavía referenciados.
5. Mantener estilos explícitos separados de tema, herencia y apariencia efectiva; preservar propiedades desconocidas. El cambio de estilo de la raíz puede afectar visualmente a descendientes sin modificar sus propiedades.
6. Matrix puede anidarse como rama; preservar el orden nativo de columnas, el papel leading-column, labels, filas y celdas. La proyección visual coloca la columna principal primero según la muestra. No reconstruir una Matrix desde ramas etiquetadas sin esquema explícito y validación.
7. Aplicar una política de preservación no destructiva, con informe de cambios y pruebas de regresión. El contrato PMD sigue provisional: [Matrix en PMD](41-matrix-pmd.md).

### Cuestiones todavía abiertas
- Copia de SVG entre documentos, imágenes múltiples/compartidas y otros formatos; geometría explícita y estilos de relaciones y agrupaciones.
- Copia parcial de Summary/Boundary con un solo miembro, rangos no contiguos y otros tipos de movimiento.
- Ancho personalizado de columnas y formato independiente de encabezados: el usuario no logró modificar la anchura, lo que no demuestra que sea imposible.
- Cotejo detallado de los estilos de guardado y reglas de herencia; política de marcadores y validación de configuraciones.
- Fixtures sintéticos publicables, comparación automatizada completa y round-trip XMind ↔ PMD ↔ XMind: no certificados.

## Estado de la campaña

- [x] 1.1 Preparación de documentos.
- [x] 1.2 Copia de rama.
- [x] 2.1 Jerarquía y contenido.
- [x] 2.2 Identificadores.
- [x] 2.3 Marcadores.
- [x] 2.4 Estilos heredados y copia de estilo.
- [x] 2.5 Notas e imágenes: alcance básico.
- [x] 2.6 Relaciones, Summary y Boundary.
- [x] 3.1 Copia de Matrix: alcance básico.
- [x] 3.2 Auditoría final: consolidación terminada; catálogo empírico de propiedades y contrato de copia e identidad publicados; requisitos del conversor publicados; registro de limitaciones priorizadas publicado; hoja de ruta y continuidad actualizadas; [hito H-XMIND-01](audits/2026-12-01-h-xmind-01.md) establecido.

Progreso de campaña documental y experimental básica: 10/10. No equivale a certificación integral. La revisión de consolidación comprobó integridad ZIP y lectura de content.json de 22 muestras (incluidos archivos auxiliares), y volvió a comparar rama de 55 nodos, estilos y JPG redimensionado. Los archivos originales no se publican. Las pruebas históricas de guardado y capturas se conservan como evidencia registrada, no como una ejecución nueva de XMind.

## Protocolo reproducible
Registrar versión exacta de Desktop, SO, archivo de origen/destino (hash), pasos, cambios visuales, diferencias JSON y hashes de recursos. Abrir .xmind como ZIP, inspeccionar entradas JSON y recursos sin modificar originales. Comparar por ruta estructural y por identidad propia, no únicamente por ID nativo. Clasificar cada resultado como observado, inferido o pendiente. Crear fixtures sintéticos sin datos personales, imágenes privadas ni temario; publicar únicamente fixtures autorizados. No se han adjuntado binarios originales a esta referencia.

## Aplicación al proyecto

Convertir cada hallazgo en requisito y prueba de regresión de XMind ↔ PMD ↔ XMind. Prioridad: Matrix y árboles XMind como fuente preferente; filtrado DOCX RAW aplazado. Mantener esta referencia independiente del estado operativo y actualizarla tras cada experimento.
