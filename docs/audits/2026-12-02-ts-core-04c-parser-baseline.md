# TS-CORE-04C · Baseline de convergencia PMD
Fecha: 2026-12-02. Estado: inventario inicial; sin certificación de paridad.
## Referencias inspeccionadas (SHA de blob)
- Python src/xmind_md/parser.py: f3aa3817856ad693cc0a9ce4646fbe5976147e48
- Python src/xmind_md/ir_parser.py: 96114fffbcc1ee8614ca89e06e9a7065e6d4d9bd
- Python tests/test_parser.py: f61365c7a3142c9ec74026aec76be1b5ad6e5767
- Python tests/test_ir_parser.py: 90d6f8586b1a2d8abf8b75c25814cbf4b6effcfb
- TS src/markdown/parser.ts: 52e72d5dd0608022b956f65512a576f147e53f25
- TS test/markdown-conformance.test.ts: 70cade393cc3cf42eb0752e5a0db2b14545d1901
## Inventario inicial
| Grupo | Evidencia Python | Evidencia TS / verificación pendiente |
|---|---|---|
| Jerarquía e identidad | IDs estables, directiva de siguiente título, nodos detached | parseTopicHeading; comparar identidad y alcance |
| Sintaxis histórica | @conjunto y @estilo | comprobar compatibilidad sin cambiar parser anterior |
| YAML | claves únicas, normalización JSON, fechas, colisiones | yamlBody y front matter; comparar rechazo y valores |
| Contenido | listas recursivas, tabuladores, tablas y escapes, código literal | parseBlocks e inlineRuns; comparar AST/IR y diagnósticos |
| Anotaciones y recursos | notas Markdown, enlaces internos, imágenes, estilos | comparar representación y referencias |
| Entidades globales | relaciones, boundaries, summaries, extensiones, colisiones de IDs | parseDirective y corpus existente; comparar semántica |
| Procedencia | rangos inclusivos de bloques | posiciones existentes; comparar límites |
## Secuencia propuesta
1. 04C.1: fijar revisiones y construir matriz de casos sintéticos con expectativas del parser Python; ejecutar ambos motores sin tocar Python.
2. 04C.2: gramática, directivas y compatibilidad histórica; introducir cambios TS de forma optativa.
3. 04C.3: normalizar contenido, estilos, entidades y recursos hacia IR convergente.
4. 04C.4: pruebas diferenciales positivas y negativas, identidad, posiciones y pérdidas; distinguir divergencias deliberadas de defectos.
5. 04C.5: API integrada, regresiones, paquete limpio y documentación; no fusionar ni publicar automáticamente.
## Criterios
No asumir equivalencia a partir del nombre de una función. Comparar valores semánticos con normalización explícita, registrar diagnósticos y preservar capacidades TS. No usar legacySource como prueba de cobertura. Mantener Python de solo lectura y el contrato TS anterior. No se han ejecutado pruebas ni modificado parsers en este inventario inicial. La hoja de ruta consultada aún mostraba 04B.7.6 en verificación; reconciliar su estado con evidencias de CI antes de actualizarla.
