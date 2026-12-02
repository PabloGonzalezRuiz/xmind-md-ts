# TS-CORE · Hoja de ruta estratégica
Fecha: 2026-12-02. Orden explícitamente establecido por el usuario. TypeScript motor preferente; Python referencia PMD/conformidad; AstroXmind consumidor con integración no destructiva. Esta hoja prevalece sobre prioridades históricas incompatibles (incluidas las de publicación AUD-010), sin eliminar evidencias ni bloqueos. G0.1–G0.3 se conservan; G0.4–G0.7 se incorporan a las fases correspondientes, no se declaran completadas artificialmente.

| Fase | Entrega | Criterio de aceptación | Estado |
|---|---|---|---|
| TS-CORE-01 | Integrar conocimiento XMind | Copia íntegra, procedencia, índice, contratos y continuidad sincronizados | Entrega documental actual |
| TS-CORE-02 | Reparar CI TypeScript | Confirmar logs, corregir alcance mínimo, CI Ubuntu/Windows, build, distribución y preflight verificables | Siguiente |
| TS-CORE-03 | Inventariar funcionalidades transferibles de AstroXmind | Ubicación, responsable, pruebas, límites y matriz CV; proteger TreeTable, editores e identidad; completar G0.4–G0.6 | Pendiente |
| TS-CORE-04 | Incorporar parser PMD Python | Contraste gramática PMD 1.0, IR 1.1 Python vs TS IR 1.0, migración versionada y fixtures; compatibilidad existente | Pendiente |
| TS-CORE-05 | Separar CLI del núcleo | API pública versionada, núcleo portable, adaptadores Node/navegador; CLI mantiene contrato | Pendiente |
| TS-CORE-06 | Códec nativo XMind | Lector/escritor ZIP/JSON seguro, preservación opaca, identidad, recursos, Matrix primero; G0.7 y MATRIX-01; no pérdida silenciosa | Pendiente |
| TS-CORE-07 | Unificar pruebas de conformidad | Fixtures sintéticos públicos, pruebas CV/ID/RT, Matrix round-trip Desktop, seguridad, regresiones | Pendiente |
| TS-CORE-08 | Integración progresiva AstroXmind | AX-INT-00–06 y AX-R01–08, MATRIX-02/03 según dependencias, simulación y aceptación antes de escritura | Pendiente |

Las pruebas acompañan cada fase, no se aplazan todas a 07. Resolver incompatibilidad Node 22/24 y TS 5.8/6 mediante pruebas aisladas. Revisión de seguridad PROD-SEC-001 y backend antes de habilitar distribución o procesar datos no confiables; no desactivar lint ni aplicar actualizaciones masivas. No publicar, fusionar ni migrar datos sin aprobación y validación. Investigación nativa [índice](research/xmind/README.md). [Auditoría G0.2](https://github.com/PabloGonzalezRuiz/AstroXmind/blob/a918adf2b823e926835bcc640ccb746cc306bb55/docs/audits/2026-12-02-g0-2-typescript.md), [G0.3](https://github.com/PabloGonzalezRuiz/AstroXmind/blob/a918adf2b823e926835bcc640ccb746cc306bb55/docs/audits/2026-12-02-g0-3-astroxmind.md). TEM-RAW-01 aplazado, no eliminado. Mantener catálogo aceptado solo lectura; no transferir originales privados.

## Reanudación
TS-CORE-02: revisar fallo Lint en run 43584479145; inspección estática apunta a process, Buffer, console en scripts/probe-xmind-generator.js; confirmar mensajes exactos antes del parche. Verificar CI, distribución y preflight en SHA nuevo. No asumir que una auditoría de dependencias exitosa elimina vulnerabilidades. No resolver otros problemas a ciegas.
