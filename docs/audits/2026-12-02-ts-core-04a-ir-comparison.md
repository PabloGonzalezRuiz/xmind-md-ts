# TS-CORE-04A — Comparación de contratos IR
2026-12-02. Prioridad aprobada: comparar capacidades y comportamiento antes de elegir; la numeración de versiones no establece superioridad.
## Evidencia estática
Python: [esquema](https://github.com/PabloGonzalezRuiz/xmind-md/blob/architecture/pmd-ir-roadmap/docs/ir-schema.json) blob cb6c85652279cd4650da25aab43ae20e8882ca55; parser PMD y tests/test_pmd_parser.py. TS: [esquema](../../spec/ir-v1.schema.json) blob 6646a726914ea329b3c0a06c1792eef375699a33; src/styles/style-engine.ts, src/validation/semantic-validator.ts, src/markdown/parser.ts.
| Capacidad | Python | TS | Propuesta provisional |
|---|---|---|---|
| Documento | metadata directa | document separado | preservar TS y mapear |
| Jerarquía | kind, semantic_role, layout, structure | role, children | combinar |
| TreeTable | referencias por ID | sin campo normalizado | incorporar Python |
| Matrix nativa | no demostrada | no demostrada | contrato nuevo |
| Anotaciones | IDs, marcadores estructurados, tareas | marcadores y etiquetas strings, notas bloques | combinar |
| Recursos | tipo, ruta, SHA, tamaño, audio/adjuntos | URI, mediaType, alt/title | combinar |
| Enlaces | colección con ID y kind | hyperlink único, enlaces inline | combinar |
| Contenido | ecuaciones, raw, colspan/rowspan | citas con bloques, listas start, alineación, marcas inline | combinar |
| Procedencia | líneas, heading/source_id | líneas y columnas por bloque | combinar |
| Estilos | ref, overrides, resolved, catálogo PMD | sets extends, roles, trazabilidad por propiedad | conservar motor TS, evaluar semántica PMD |
| Relaciones/grupos | ID y referencias | equivalentes más kind y posición en relaciones | combinar |
| Validación | schema y reglas PMD | schema runtime y límites semánticos | combinar criterios |
| Hojas | una | una | ampliar después sin pérdida silenciosa |

## Matriz de pruebas obligatoria
C01 mínimos y completos; C02 tipos/versiones/campos inválidos; C03 IDs estables y duplicados; C04 referencias adelantadas, ciclos, huérfanos y orden; C05 roles, estilos, herencia, null frente a ausencia, precedencia, trazabilidad; C06 TreeTable referencias, celdas y duplicados; C07 Matrix y hojas múltiples (bloqueadas hasta códec); C08 contenido anidado, listas start, tablas con celdas combinadas, ecuaciones/raw; C09 notas, tareas, etiquetas y marcadores con identidad; C10 recursos/adjuntos/audio, hash y enlaces; C11 relaciones, límites y resúmenes; C12 posiciones de origen; C13 extensiones desconocidas y pérdida de información; C14 YAML estricto y directivas PMD; C15 determinismo y normalización semántica; C16 adaptación ida/vuelta con comparación de diferencias; C17 regresión de suites originales y CLI/paquete; C18 XMind Desktop apertura, edición, guardado y relectura (fase 06/07).
Por cada caso registrar entrada, versión/SHA, resultado de esquema, parser, validador y adaptador separadamente; distinguir aprobado, rechazado esperado, no soportado y no ejecutado. No atribuir capacidad funcional por mera presencia de campo en schema. Comparar objetos normalizados sin ocultar pérdida; rechazar explícitamente conversiones no representables.
## Decisión
No hay ganador global demostrado. Evaluar una síntesis sobre el núcleo TS con adaptadores versionados para ambos contratos, sin alterar el IR existente ni asignar todavía versión de destino. Preservar fixtures y 129 pruebas históricas por plataforma. No fusionar ramas ni reemplazar modelos hasta resultados. Pruebas dinámicas pendientes; este documento es análisis estático, no certificación.

## Ejecución dinámica 2 (verificada)
[Run 46841825122](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46841825122), job 143324126988: éxito. Python 206 aprobadas, 2 omitidas; TS 129 aprobadas y verify completo. Ambos producen árbol equivalente, IDs explícitos, repetición determinista del parser, deduplicación de imágenes; ambos rechazan YAML duplicado. Python admite el salto de encabezado probado y PMD TreeTable; TS los rechaza. Dos exportaciones del mismo árbol producen IDs nativos idénticos en Python y distintos en TS; esto no prueba preservación de IDs importados. Los resultados retornados por validadores deben interpretarse por valid, no por ausencia de excepción. Se amplían C09, C10, C11 y C13 y se publican observaciones completas de estilos e identidad en logs. Pendiente verificar nueva ejecución; C07 y C18 requieren códec/Desktop, C16 no es round-trip completo.

## Ejecución dinámica 3 (verificada)
Run 46842180744, job 143325301824, éxito. Ambos IDs automáticos cambian al reordenar hermanos; Python rechaza enlace topic:missing y TS valida true; ambos coinciden en cascada color/tamaño y grupos; null se conserva en Python y reinicia al valor de sistema en TS; ambos rechazan recurso ausente y conservan extensión IR probada. Python admite anotaciones estructuradas; TS rechaza la directiva combinada en labels (no atribuir rechazo individual a todos sus campos). CI de rama 46842180604 falló por process no definido en script de laboratorio, no en motor: se corrige import explícito sin desactivar lint. [Contrato candidato](../ir-convergence-candidate.md), 12 invariantes propuestas, aún no implementadas. C16 migración y C18 Desktop pendientes.

## Decisión de alcance: convergencia unidireccional
Convergencia unidireccional (decisión del usuario, 2026-12-02): Python → TypeScript. Python queda como referencia de solo lectura y baseline de conformidad. No modificar su código, esquema, parser, dependencias, CI ni ramas. Implementar en TS las capacidades útiles de Python y preservar las fortalezas de TS. Adaptadores de entrada Python histórico → TS candidato y TS histórico → TS candidato; no se exige retorno al IR Python ni paridad de motores. Se mantiene la reversibilidad XMind ↔ PMD. Registrar mejoras TS → Python como backlog futuro, sin implementarlas ni exigirlas para el cierre.
C16: migración de entrada hacia TS, equivalencia semántica y detección de pérdidas. No requiere adaptación inversa a Python.
