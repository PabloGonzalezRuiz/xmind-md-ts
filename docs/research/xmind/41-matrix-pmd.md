# MATRIX-01 · Contrato PMD Matrix (borrador v0.1)

Prioridad autorizada 01-12-2026. Fuente preferente: árboles XMind del usuario. RAW DOCX aplazado.

## Evidencia nativa

Inspección directa de content.json de TAI.LBR.2025V3 · Directorio.xmind, hoja 92.Reglas de formato. rootTopic.structureClass = org.xmind.ui.spreadsheet. En rootTopic.extensions, provider del mismo nombre contiene entrada columns, cuyo content es una lista ordenada de leading-column y column. En esta hoja: ID / Selector, Clase, Prioridad, Activo. Cada fila es un topic de children.attached; cada celda es un hijo attached de la fila, labels contiene el nombre de columna. R001 tiene marcador en fila y tres celdas con títulos F01, 10, true. ID de cada topic independiente. No inferir que la posición de hijo equivale a la columna. El archivo privado no se publica.

## Propuesta de representación

PMD debe distinguir Matrix de TreeTable y conservar el modelo de documento. Representación inicial propuesta: bloque delimitado de datos JSON versionados, con identificador de hoja y rootTopic nativo completo, metadatos de hoja y manifiesto de recursos; mantener contenido desconocido sin cambios. Una proyección derivada para el renderizador expone columnas, filas, celdas y marcadores; no es segunda fuente de verdad. No imponer sintaxis definitiva hasta probar integración con PMD real. El JSON es un primer transporte reversible, no la interfaz editorial definitiva.

Ejemplo sintético de proyección: columnas [ID / Selector, Clase, Prioridad, Activo]; fila R001, marcador TM, celdas F03, 10, true. El texto y los tipos originales se conservan; interpretar prioridad y booleano solo en el validador de reglas.

## Invariantes y errores

Conservar IDs, orden, títulos, notas, estilos, marcadores, extensiones, recursos y campos no reconocidos; no generar identificadores al importar. Asociación por labels, no por índice. Validar columnas duplicadas/ambiguas, etiquetas desconocidas, celdas múltiples o ausentes; conservar el original e informar, no corregir silenciosamente. Mantener metadatos externos y binarios por hash, sin incluir datos privados en fixtures públicos. No asumir que una celda admite marcadores independientes en la interfaz Desktop. Para reglas, selector AND en fila, clase independiente, mayor prioridad prevalece; empate incompatible = error. 

## Entregas y aceptación

MATRIX-01: modelo y códec probado contra fixture sintético, después muestra privada. MATRIX-02: tabla accesible con encabezados y primera columna, estilos y marcadores fieles, reutilización de utilidades TreeTable sin cambiar su semántica; comparación visual con 92.Reglas. MATRIX-03: round-trip de cuatro matrices y guardado Desktop; cotejar recursos, IDs, asociaciones, notas y estilo efectivo. Motor posterior: keep/consume, prioridades, procedimientos desactivados no ejecutables. No afirmar reversibilidad de archivo completo hasta validar empaquetado y Desktop.

Estado: diseño inicial documentado, implementación y pruebas pendientes. No confundir autorización de desarrollo con resultado probado.

Actualización 03-12-2026: implementación experimental de proyección y transporte JSON en [06.4](../../native-matrix.md). No equivale al cierre de Matrix-03, a una sintaxis PMD estable ni a un archivo reescrito validado en Desktop.
