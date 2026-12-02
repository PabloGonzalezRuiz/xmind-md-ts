# TS-CORE-04D · Investigación comparativa externa
Fecha: 2026-12-02. Estado: inventario documental inicial; no cierre.
Python solo lectura; no alterar motor, catálogo privado ni publicar paquetes.

## Inventario
Licencias declaradas por API GitHub, no auditoría jurídica ni de dependencias. Revisiones SHA pendientes de fijar.
| Repositorio | Licencia | Interés |
|---|---|---|
| [xmindltd/xmindmark](https://github.com/xmindltd/xmindmark) | MIT | DSL y conversión |
| [xmindltd/xmind-embed-viewer](https://github.com/xmindltd/xmind-embed-viewer) | MIT | Visor web |
| [xmindltd/xmind-viewer](https://github.com/xmindltd/xmind-viewer) | MIT | SVG |
| [Erlichooo/xmind-mcp](https://github.com/Erlichooo/xmind-mcp) | MIT | Edición y estilos |
| [mab-go/xmind-mcp](https://github.com/mab-go/xmind-mcp) | MIT | Operaciones locales |
| [tobyqin/xmindparser](https://github.com/tobyqin/xmindparser) | MIT | Lectura XMind |
| [dannbleeker/mindmap-studio](https://github.com/dannbleeker/mindmap-studio) | Apache-2.0 | Multiformato |
| [wanglin2/mind-map](https://github.com/wanglin2/mind-map) | MIT | Editor y estilos |
| [freeplane/freeplane](https://github.com/freeplane/freeplane) | GPL-2.0 | Reglas y automatización; referencia funcional sin copiar código |
| [markmap/markmap](https://github.com/markmap/markmap) | MIT | Render Markdown |
| [remarkjs/remark](https://github.com/remarkjs/remark) | MIT | AST |
| [unifiedjs/unified](https://github.com/unifiedjs/unified) | MIT | Pipeline AST |
| [ProseMirror/prosemirror-markdown](https://github.com/ProseMirror/prosemirror-markdown) | MIT | Edición estructurada |
| [yjs/y-prosemirror](https://github.com/yjs/y-prosemirror) | MIT | Sincronización |
| [apeyroux/mcp-xmind](https://github.com/apeyroux/mcp-xmind) | Sin confirmar | No copiar |
Otros candidatos pendientes de inspección: [XMinder](https://community.obsidian.md/plugins/xminder), [Mind Elixir](https://docs.mind-elixir.com/), [nicepkg](https://lobehub.com/fr/mcp/nicepkg-xmind-mcp-server/), Pandoc, d3-hierarchy, d3-flextree, ELK, fast-check, fflate, jsondiffpatch.
## MCP oficial
[XMind](https://xmind.com/integrations/mcp) y [guía](https://xmind.com/user-guide/xmind-mcp) documentan https://app.xmind.com/api/mcp, OAuth, Streamable HTTP. No conexión ni prueba ejecutada. Adaptador remoto opcional separado del núcleo, autorización explícita, mapas ficticios, sin secretos en CI.
## Matriz preliminar
| Capacidad | Valor | Coste | Riesgo | Prioridad |
|---|---|---|---|---|
| Códec y preservación | Alto | Medio | pérdida silenciosa | P0 / 06 |
| Reglas y estilos | Alto | Medio | GPL, scripts arbitrarios | P0 / 06 |
| AST extensible | Alto | Medio | divergencia PMD | P0 / 05–07 |
| Pruebas generativas | Alto | Bajo | generadores sesgados | P0 / 07 |
| ZIP seguro | Alto | Medio | expansión, rutas | P0 / 06 |
| Edición delta | Alto | Alto | identidad y concurrencia | P1 / 08 |
| Layout | Medio | Medio | fidelidad Matrix | P1 / 08 |
| MCP remoto | Alto | Medio | OAuth y privacidad | P1 / futuro |
| Pandoc | Medio | Medio | pérdida editorial | P2 / RAW aplazado |
## Laboratorio propuesto, no ejecutado
D-T01: comparar lectores con fixture sintético de IDs, orden, notas, enlaces, recursos, grupos, relaciones, Matrix y propiedad desconocida. D-T02: XMindMark y PMD, directivas, posiciones y escapes. D-T03: precedencia, herencia, reset, override, paleta profundidad y filas. D-T04: árboles generativos, IDs inmutables, no ciclos, replay JSON, semilla fija. D-T05: ZIP con nombres peligrosos, duplicados, límites y preservación opaca; rechazo seguro. D-T06: layout 100/1000/10000 nodos, tiempos, memoria y solapamientos. D-T07: edición/delta, movimientos, borrado y conflictos sin cambiar IDs. D-T08: MCP oficial con consentimiento OAuth y mapa ficticio.
Fijar SHA, inspeccionar LICENSE y dependencias, ejecutar en entorno aislado sin secretos, registrar comandos/resultados/pérdidas. No incorporar dependencias automáticamente. Cierre requiere pruebas reproducibles prioritarias y backlog definitivo.
04C.5 CI integración 46948320571, IR lab 46948320612, preflight 46948320298, distribución 46949224376 y CI posterior 46950648507 correctos; laboratorio PMD acumulado y AUD-009 corregido pendientes de evidencia específica.
