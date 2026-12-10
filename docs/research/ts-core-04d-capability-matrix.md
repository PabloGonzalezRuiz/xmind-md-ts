# 04D.3 — Matriz comparativa y selección de capacidades
2026-12-02. Evaluación documental, no benchmark ni aceptación de dependencias. Baseline: [PMD convergente](../pmd-convergent.md), [ADR SDK](../decisions/ADR-0001-xmind-sdk.md), [estilos legacy](../style-system.md), [laboratorio MAP](xmind/map-configuration-lab.md), [inventario externo](ts-core-04d-external-comparison.md), [reglas](ts-core-04d-declarative-rules.md). Se releyeron package.json y los contratos. El motor ya depende de unified 11.0.5, remark-parse 11.0.0, remark-directive 3.0.1, remark-frontmatter 5.0.0, remark-gfm 4.0.1, yaml 2.9.1, ajv2020 alias AJV 8.20.0, ajv-formats 3.0.1, xmind 2.2.33; Node >=24, exports vacío, private. No incorporar duplicados.

## Matriz
Valor/coste/riesgo cualitativos, no mediciones. P0 bloquea fase funcional; P1 mejora posterior; P2 opcional.
| Capacidad | Baseline propio | Referencia | Decisión | Valor/coste/riesgo | Prioridad |
|---|---|---|---|---|---|
| AST Markdown | parser convergente | unified/remark existentes | conservar | alto/bajo/bajo | P0 05 |
| Validación y replay | AJV y trazabilidad | AJV existente | conservar | alto/bajo/bajo | P0 05 |
| Exportación inicial | SDK validado AUD-009 | xmind 2.2.33 | mantener adaptador, no tipos SDK en core | alto/bajo/medio | P0 05 |
| ZIP/JSON nativo | no round-trip | fflate vs JSZip | prueba aislada de portabilidad y seguridad | alto/medio/alto | P0 06 |
| Lectura comparativa | sin lector completo | xmindparser, MCP locales, MindMap Studio | oráculos parciales, no adoptar a ciegas | alto/medio/alto | P0 06 |
| Tema/esqueleto | evidencia MAP | Desktop | preservar envelope y excepciones, no simular motor propietario | alto/medio/alto | P0 06 |
| Matrix | contrato y evidencia | Desktop | implementación propia por identidades/labels | alto/alto/alto | P0 06 |
| Selectores | catálogo actual | unist-util-select | evaluar frente a predicados tipados propios | alto/medio/medio | P1 06 |
| Cascada | dos perfiles existentes, legacy y convergente | Freeplane/CSS | reutilizar núcleo; no mezclar semánticas reset | alto/medio/medio | P1 06 |
| Procedimientos | diseño | unified/Freeplane/JsonLogic | acciones registradas, sin scripts arbitrarios | alto/medio/alto | P1 tras códec |
| Generativos | Vitest | fast-check | evaluar dependencia dev | alto/bajo/medio | P0 07 |
| Edición delta | pendiente | ProseMirror, jsondiffpatch | evaluar después, mantener IDs estables | medio/alto/alto | P1 08 |
| Render | AstroXmind TreeTable | D3/ELK/visor embed | evaluación separada, no reemplazar editor | medio/alto/medio | P1 08 |
| Colaboración | no requerida ahora | Yjs | aplazar | bajo/alto/alto | P2 |
| Intercambio DSL | PMD existente | XMindMark | adaptador opcional | medio/medio/medio | P2 |
| MCP/CLI | no necesario para core | oficial y terceros | opcional, caja negra sin secretos, consentimiento y costes | medio/medio/alto | P2 |
| Simulación colores | innecesaria según usuario | XMind | aplazar | bajo/alto/alto | P2 |

## Nuevas comprobaciones documentales
README inspeccionados, blob exacto, licencia declarada por metadata API (no auditoría jurídica de paquete):
- https://github.com/tobyqin/xmindparser — a543c04ed6fc4b9c68c45d4dc6ba0a2ba0bddc15 MIT, lectura moderna/legacy, Python; no demuestra preservación completa.
- https://github.com/Erlichooo/xmind-mcp — 23f297808f96688a6988bb174d1eea7085d696f0 MIT, declara CRUD y estilo básico.
- https://github.com/mab-go/xmind-mcp — 859b5d3db5ff2dd29dffd20136ab1caefd941e53 MIT, declara 27 herramientas locales Go.
- https://github.com/dannbleeker/mindmap-studio — 527380572b8d23f43cf914d1f6c0b24836a0f03f Apache-2.0, modelo canónico local-first y formatos múltiples; README actual cita React Flow (descripción repo cita mind-elixir, no asumir backend por metadata).
- https://github.com/101arrowz/fflate — 36e0654f28dafb8a121ed8880d6cd9e890898f4c MIT, ZIP JS; no adoptar sus benchmarks promocionales como propios.
- https://github.com/wanglin2/mind-map — e264b3e53a5745e43b75a2fc5e6d7fb0fd703de4 MIT, README declara librería web sin mantenimiento; descartar dependencia principal.
- https://github.com/xmindltd/xmind-viewer — b63a933f26415d2d9ea79f7ee227468f0f95f099 MIT, README deprecated; descartar producción.
- https://github.com/jruizgit/rules — 7ba46e7ea7226d138b3ed72c2ed00be6c44ae932 MIT, Rete/C orientado eventos; complejidad innecesaria para árbol por lotes, no incorporar.
- Consulta README fast-check y unist-util-select devolvió 404; capacidades candidatas no verificadas en código en esta fase. Referencias https://fast-check.dev/ y https://unifiedjs.com/explore/package/unist-util-select/. Fijar revisiones/licencias y auditar código antes de ejecución.
SDK: ADR confirma exportador ya integrado, no lector desde 2.2.0 y defecto addLabel (schema histórico vs array); preservar arrays modernos, no perpetuar workaround en códec nativo. No declarar round-trip. El catálogo de estilos legacy usa vocabulario neutral y reset a default del sistema; candidato PMD tiene replay propio. Adaptar sin imponer cascada XMind global.

## Selección laboratorio 04D.4
Orden propuesto: L01 inventario y fijación de versiones/LICENCE; L02 ZIP (D-T05) comparar entradas/bytes, traversal, duplicados, límites y Node/navegador; L03 lector diferencial (D-T01) fixture sintético con tema/Matrix/referencias/recursos/opacos, registrar pérdidas; L04 reglas (D-T03/R01–R10) predicados tipados vs selector externo, sin scripts; L05 propiedades generativas (D-T04) semillas, contraejemplos e identidad; L06 XMindMark (D-T02) solo si no retrasa núcleo. Layout/delta/MCP diferidos a sus fases. Cada prueba registra versión, SHA, comandos, fixture, expectativas, resultado, duración y pérdidas. Ninguna prueba nueva ejecutada ni dependencia aprobada. Cierre 04D.3 documental, 04D.4 pendiente. Python solo lectura, no modificar motor ni catálogo privado.

Actualización posterior: [04D.4 laboratorio ejecutado localmente](../../research/experimental-comparison/README.md); consultar el informe para el alcance parcial y decisiones. Ninguna dependencia productiva adoptada.
