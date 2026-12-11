# HYBRID-EDIT-01 — Edición bidireccional Wiki ↔ XMind

Decisión arquitectónica permanente de Pablo, 2026-12-11. Objetivo planificado después de estabilizar PMD-AI y sus controles de interoperabilidad; no iniciar implementación ahora. No sustituye MET-01 ni autoriza publicar, migrar contenidos, cambiar el pin del núcleo o ampliar permisos. La tablet TCL es el dispositivo prioritario para la aceptación visual de TreeTable y del circuito de estudio, conservando funcionalidad y accesibilidad en otros dispositivos; la aceptación de una muestra no equivale a aceptación general.

## Contrato objetivo

Desde cualquier rama del árbol de navegación de AstroXmind se podrá exportar un archivo XMind editable que contenga el propio nodo seleccionado como raíz única (punto de entrada) y todos sus descendientes, con sus contenidos y relaciones. El punto de entrada identifica inequívocamente repositorio/espacio de trabajo, navegación activa e identidad persistente de la raíz; el archivo se vincula a una revisión base verificable. No se debe aceptar una importación destinada a otra navegación, raíz o espacio sin un procedimiento explícito distinto.

Cada nodo existente conserva su identidad AstroXmind independiente del título, ruta, orden y padre; los IDs nativos XMind y su vinculación se preservan cuando corresponda. El mecanismo de transporte de metadatos será elegido tras ensayos reales de apertura, edición, copia, guardado y reapertura en XMind Desktop. No asumir que extensiones arbitrarias sobreviven. No incluir credenciales, secretos ni datos ajenos a la rama autorizada. Identificadores y esquema de metadatos concretos quedan por diseñar.

Al volver a importar, analizar recursivamente el archivo, validar identidad, pertenencia, integridad, estructura, orden de hermanos y relaciones padre-hijo. Un nodo reconocido actualiza el contenido existente conservando identidad y vínculos; puede cambiar título, padre y orden. Un nodo genuinamente nuevo recibe una identidad persistente, documento y entrada de navegación, y se conecta a padre y hermanos, también en ramas nuevas anidadas. Ausencia de metadatos no basta si existe evidencia de pérdida de identidad: distinguir alta genuina, copia, identidad duplicada, corrupción y pérdida de metadatos; bloquear ambigüedades. La raíz también puede editar su contenido, pero no sustituir su identidad ni escapar del ámbito exportado. No inferir identidad por título ni sobrescribir por posición.

El plan diferencial compara tres estados: revisión base de exportación, wiki actual y XMind editado. Conservar cambios concurrentes no conflictivos; detectar conflictos de contenido, identidad, movimiento, orden, eliminación y referencias. Previsualizar altas, modificaciones, movimientos, reordenaciones y posibles bajas; no eliminar automáticamente nodos ausentes. Resolver conflictos y eliminaciones explícitamente. Aplicar los cambios aprobados como una transacción versionada Git con comprobación de revisión vigente, integridad de enlaces y navegación, idempotencia/reimportación y reversión verificable; evitar escrituras parciales. Proteger fuentes canónicas, elaboraciones aprobadas, historial y datos privados; una importación no autoaprueba ni publica.

## Separación de responsabilidades

AstroXmind posee el contexto de navegación, catálogo, permisos, documentos, plan diferencial de dominio, resolución de conflictos, persistencia y UI. xmind-md-ts proporciona las primitivas portables de lectura/escritura nativa, identidad y metadatos, validación y transformación estructural reversible sobre IR/PMD; no depende del catálogo ni de GitHub. Compartir un contrato versionado y pruebas de conformidad, no duplicar la gramática. La restauración nativa vinculada actual TT05 es limitada y rechaza cambios de topología: no presentarla como soporte ya implementado de edición estructural general. Cualquier ampliación requiere diseño explícito y regresiones, sin romper consumidores existentes.

## Secuencia futura (no iniciada)

1. HYBRID-01: contrato de punto de entrada, identidad y metadatos, ensayo de supervivencia Desktop.
2. HYBRID-02: exportación recursiva de rama y manifiesto de revisión base.
3. HYBRID-03: edición nativa, identificación de altas/copias y validación de topología.
4. HYBRID-04: diferencias estructurales y comparación a tres bandas, simulación de solo lectura.
5. HYBRID-05: plan transaccional de altas/actualizaciones, integración de navegación y referencias.
6. HYBRID-06: conflictos, bajas explícitas, rollback, idempotencia, seguridad y pruebas adversariales.
7. HYBRID-07: integración UI y piloto reversible en rama de prueba, aceptación Desktop y TCL; escalado solo tras evidencia y autorización.

Puertas de aceptación: conservación literal y de identidades/referencias, roundtrip real Desktop, altas anidadas y movimientos sin duplicados, conflictos concurrentes detectados, importaciones cruzadas rechazadas, fallos sin escritura parcial, reversión exacta del estado lógico, navegación coherente y aceptación visual TCL. Los detalles de implementación, schema, API y política de mezcla se decidirán en su fase; este documento no acredita capacidades ya disponibles.
