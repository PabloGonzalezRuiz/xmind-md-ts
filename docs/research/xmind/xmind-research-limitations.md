# XM-RISK-01 · Limitaciones, riesgos y pruebas pendientes v0.1

Fecha: 2026-12-01. Tarea 3.2.5. Registro de planificación, no resultados de pruebas nuevas.
Fuentes: [investigación](xmind-native-research.md), [catálogo JSON](xmind-json-property-catalog.md), [identidad](xmind-copy-identity-contract.md), [requisitos](xmind-pmd-converter-requirements.md), [Matrix](41-matrix-pmd.md).

## Criterios
P0: riesgo de pérdida, corrupción, seguridad o identidad; bloquea la escritura afectada. P1: incompatibilidad funcional relevante; bloquea la capacidad afectada. P2: fidelidad visual o comportamiento auxiliar; preservar datos y declarar reservas. P3: ampliación de alcance. Prioridades propuestas, no probabilidades medidas. Todas las entradas siguientes están abiertas. G0–G5 corresponden a XM-PMD-01; las referencias CV, ID y RT remiten a los contratos existentes. Las pruebas nativas previas no equivalen a regresiones del conversor.

## Registro
| Riesgo | Prioridad | Límite o incertidumbre | Mitigación y condición de cierre | Trazabilidad / puerta |
|---|---|---|---|---|
| XR-01 | P0 | PMD existente y reparto entre repositorios no contrastados | Revisar código, versiones y fixtures; acordar fuente de verdad y adaptador antes de fijar sintaxis | CV-16, G0 |
| XR-02 | P0 | manifest.json, metadata.json y entradas ZIP no catalogados exhaustivamente | Inventario de entradas, dependencias y hashes; preservar opacos; comprobar empaquetado Desktop | CV-01–03,15; RT-07; G0/G4 |
| XR-03 | P0 | No hay round-trip Matrix certificado | Fixture sintético, cuatro matrices privadas, comparación estructural y guardado Desktop | CV-13–14,20; RT-06; G1/G3 |
| XR-04 | P0 | No hay round-trip de documento completo certificado | Comparar hojas, orden, valores tipados, referencias, recursos y entradas desconocidas | CV-02–12,15,18,20; RT-01–07; G4 |
| XR-05 | P0 | Notas de origen duplicadas al copiar; identidad semántica ambigua | Reconciliar base, archivo y catálogo; probar REUSE/FORK y reintentos; no sobrescribir | CV-06–07,19,23; ID-01–03,10,12,14; G5 |
| XR-06 | P0 | Eliminación e importación parcial pueden afectar conocimiento compartido | Probar alcance explícito, conservación de referencias y eliminación autorizada | CV-19,23; ID-11–12; G5 |
| XR-07 | P0 | Extensiones desconocidas pueden contener referencias | Preservación opaca; bloquear cambios incompatibles hasta disponer de adaptador tipado | CV-15; ID-13; RT-07; G1/G4 |
| XR-08 | P0 | ZIP, rutas, SVG y JSON no confiables | Pruebas de traversal, duplicados, expansión excesiva, SVG activo, claves duplicadas y límites | CV-26–27; RT-10; antes de procesar entradas no confiables |
| XR-09 | P0 | Colisiones de marcador y recursos compartidos | Validar IDs, definición y hash; no borrar recursos usados; probar colisiones | CV-10–11; ID-09; RT-04; G1/G4 |
| XR-10 | P0 | Escritura interrumpida, cambios concurrentes o duplicación de operaciones | Simulación, revisión base, reserva persistente, recuperación y pruebas de reintento | CV-18–19,23; ID-10,12; RT-08; G4/G5 |
| XR-11 | P1 | Matrix: etiquetas ambiguas, columnas duplicadas, celdas múltiples/ausentes | Fixtures positivos y negativos; diagnosticar, preservar, no autocorregir | CV-13–14; RT-06; G1 |
| XR-12 | P1 | Summary/Boundary: miembro aislado, rango no contiguo, movimientos entre padres sin verificar | Experimentos Desktop y política explícita; bloquear edición ambigua | CV-09; ID-06–07; RT-03; G4 |
| XR-13 | P1 | Relaciones: geometría/estilos explícitos, movimientos y relaciones externas sin verificar | Casos Desktop y validación de extremos; no aplicar regla de copia a importaciones parciales | CV-08–09,12; ID-04–05; RT-02; G4 |
| XR-14 | P1 | Copia SVG y recursos compartidos no comprobados en todas las variantes | Copiar SVG, cotejar hash, guardar; eliminar una referencia y verificar supervivencia de las demás | CV-03,11; RT-04; G4 |
| XR-15 | P1 | Semántica de clases, marcadores, empates, procedimientos y consumo aún no implementada | Esquemas versionados; pruebas de prioridades, desactivación, rollback y repetición | CV-17,24–25; RT-09; G5 |
| XR-16 | P2 | Anchura de columnas y estilo independiente del encabezado Matrix no verificados | Intentar ajuste en Desktop; comparar JSON y capturas; no inventar campos | CV-12,21; RT-05–06; G2 |
| XR-17 | P2 | Herencia efectiva, temas y cambios de IDs de estilo durante guardado | Comparar muestras antes/después, distinguir propiedades explícitas y visuales | CV-12,20–21; RT-05; G2/G4 |
| XR-18 | P2 | Fidelidad web, fuentes y accesibilidad no validadas | Comparación visual de 92.Reglas de formato; teclado, móvil, encabezados, contraste | CV-21; G2 |
| XR-19 | P1 | Fixtures reproducibles públicos todavía no publicados | Crear casos sintéticos sin material privado ni recursos sin licencia; registrar hashes y versión | CV-27; G1 |
| XR-20 | P3 | Compatibilidad XML legado, otros clientes, versiones y propiedades no observadas | Matriz versionada de capacidades; transporte opaco o bloqueo; no prometer soporte universal | CV-28; posterior a G4 |

## Secuencia de comprobaciones

- G0: XR-01, inventario XR-02, definir límites de seguridad XR-08. No fijar sintaxis definitiva sin revisar código.
- G1 / MATRIX-01: XR-03 (parte de códec), XR-07, XR-09 (recursos Matrix), XR-11, XR-19. Fixtures sintéticos y pruebas automáticas antes de usar muestras privadas.
- G2 / MATRIX-02: XR-16–18. Renderizado accesible con leading-column visual primero y asociaciones por labels; limitaciones visibles.
- G3 / MATRIX-03: cerrar XR-03 con cuatro matrices y guardado Desktop, verificar referencias y hashes. No certificar documento completo.
- G4: XR-02,04,07–10,12–14,17 en alcance general; comparación de archivos completos y seguridad.
- G5: XR-05–06,10,15; aceptación de políticas de identidad y configuración, simulación y reconciliación antes de escribir catálogo.
- Posterior: XR-20. DOCX RAW permanece aplazado, no eliminado.

La puerta de seguridad XR-08 se aplica desde el primer lector; las pruebas se amplían al crecer el alcance. Una limitación P2 no permite declarar fidelidad visual completa, pero puede admitir transporte sin edición de sus propiedades. Las prioridades no sustituyen el orden MATRIX-01 → MATRIX-02 → MATRIX-03.

## Evidencias de cierre
Cada entrada requiere fecha, versión, fixture o referencia privada autorizada, hash, operación, resultado esperado/obtenido, diferencias, ejecutor y commit. Estados: OPEN, IN_TEST, VERIFIED, DEFERRED (justificación y alcance), BLOCKED (dependencia). No marcar VERIFIED por existir un contrato. Las decisiones REUSE/FORK y política de ampliación de agrupaciones siguen pendientes de aprobación. No publicar archivos privados ni modificar catálogo aceptado.

## Próxima tarea
3.2.6: actualizar documentación de continuidad y hoja de ruta, incorporando este registro. 3.2.7: hito documental con límites explícitos; el cierre de investigación básica no implica implementación ni certificación.
