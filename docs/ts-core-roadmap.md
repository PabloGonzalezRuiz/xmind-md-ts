# TS-CORE · Hoja de ruta estratégica
Fecha: 2026-12-02. Orden explícitamente establecido por el usuario. TypeScript motor preferente; Python referencia PMD/conformidad; AstroXmind consumidor con integración no destructiva. Esta hoja prevalece sobre prioridades históricas incompatibles (incluidas las de publicación AUD-010), sin eliminar evidencias ni bloqueos. G0.1–G0.3 se conservan; G0.4–G0.7 se incorporan a las fases correspondientes, no se declaran completadas artificialmente.

| Fase | Entrega | Criterio de aceptación | Estado |
|---|---|---|---|
| TS-CORE-01 | Integrar conocimiento XMind | Copia íntegra, procedencia, índice, contratos y continuidad sincronizados | Completada (transferencia y verificación documental) |
| TS-CORE-02 | Reparar CI TypeScript | Confirmar logs, corregir alcance mínimo, CI Ubuntu/Windows, build, distribución y preflight verificables | Completada (CI y empaquetado verificados) |
| TS-CORE-03 | Inventariar funcionalidades transferibles de AstroXmind | Ubicación, responsable, pruebas, límites y matriz CV; proteger TreeTable, editores e identidad; completar G0.4–G0.6 | Completada (inventario y responsabilidades documentados) |
| TS-CORE-04 | Incorporar parser PMD Python | Comparación prioritaria de capacidades IR independientes; contrato de convergencia, gramática PMD, migración versionada y fixtures; compatibilidad existente | Pendiente |
| TS-CORE-05 | Separar CLI del núcleo | API pública versionada, núcleo portable, adaptadores Node/navegador; CLI mantiene contrato | Pendiente |
| TS-CORE-06 | Códec nativo XMind | Lector/escritor ZIP/JSON seguro, preservación opaca, identidad, recursos, Matrix primero; G0.7 y MATRIX-01; no pérdida silenciosa | Pendiente |
| TS-CORE-07 | Unificar pruebas de conformidad | Fixtures sintéticos públicos, pruebas CV/ID/RT, Matrix round-trip Desktop, seguridad, regresiones | Pendiente |
| TS-CORE-08 | Integración progresiva AstroXmind | AX-INT-00–06 y AX-R01–08, MATRIX-02/03 según dependencias, simulación y aceptación antes de escritura | Pendiente |
| TS-CORE-09 | Seguridad y endurecimiento | Auditoría final, dependencias, controles y verificación | Pendiente |
| TS-CORE-10 | Publicación oficial y distribución npm | Release y paquete tras aceptación funcional y seguridad | Pendiente |

Las pruebas acompañan cada fase, no se aplazan todas a 07. Resolver incompatibilidad Node 22/24 y TS 5.8/6 mediante pruebas aisladas. Por decisión del usuario, auditoría final y actualización de dependencias aplazadas a 09; mantener protecciones mínimas durante desarrollo y no procesar entradas no confiables sin controles validados; no desactivar lint ni aplicar actualizaciones masivas. No publicar, fusionar ni migrar datos sin aprobación y validación. Investigación nativa [índice](research/xmind/README.md). [Auditoría G0.2](https://github.com/PabloGonzalezRuiz/AstroXmind/blob/a918adf2b823e926835bcc640ccb746cc306bb55/docs/audits/2026-12-02-g0-2-typescript.md), [G0.3](https://github.com/PabloGonzalezRuiz/AstroXmind/blob/a918adf2b823e926835bcc640ccb746cc306bb55/docs/audits/2026-12-02-g0-3-astroxmind.md). TEM-RAW-01 aplazado, no eliminado. Mantener catálogo aceptado solo lectura; no transferir originales privados.

## TS-CORE-04 · Prioridad previa obligatoria: comparación y convergencia IR

Por decisión del usuario (2026-12-02), las versiones de desarrollos independientes no son indicadores de superioridad. Antes de portar PMD, comparar capacidades y comportamiento real de ambos IR, considerar una síntesis y validar con pruebas reproducibles. [Auditoría TS-CORE-04A y matriz de 18 grupos de pruebas](audits/2026-12-02-ts-core-04a-ir-comparison.md). Mantener el contrato TS existente y no asignar versión de destino hasta disponer de evidencia. TS-CORE-04 sigue abierta; tres ejecuciones del laboratorio completadas, contrato candidato [U01–U12](ir-convergence-candidate.md) pendiente de implementación y pruebas de migración. No elegir versión por numeración.

## TS-CORE-06 · Requisito opcional futuro: lenguaje declarativo de reglas XMind

Acordado el 2026-12-02. Diseñar una capacidad nativa del motor TypeScript para asociar marcadores, colores, clases y propiedades de nodos XMind a órdenes declarativas de interpretación, tratamiento, transformación y representación de estructuras (incluida Matrix), mediante perfiles versionados independientes de AstroXmind. Evaluar una DSL propia o un esquema declarativo JSON/YAML, con reglas de selección, precedencia, herencia, diagnóstico y simulación; preservar por defecto información no interpretada. Evaluar perfiles externos y, opcionalmente, embebidos en XMind, previa comprobación de que Desktop los conserva al guardar. No ejecutar código arbitrario incluido en documentos; las operaciones disponibles deberán ser explícitas y validadas. Usar un perfil de convocatoria como caso de conformidad sintético sin acoplar el motor al dominio de oposiciones. El diseño se contemplará en TS-CORE-06; la implementación completa queda como evolución opcional posterior, sin bloquear el códec básico ni alterar el orden de las fases. No se ha implementado aún.

## TS-CORE-06 · Requisito opcional futuro: simulación de temas y coloración automática XMind

Acordado el 2026-12-02. Investigar, después de las prioridades funcionales actuales, los mecanismos nativos de formateo de XMind y reproducirlos como opciones del motor TypeScript y de su futuro lenguaje declarativo. Prioridad: los temas utilizados habitualmente por el usuario que asignan colores progresivamente según la profundidad jerárquica; contemplar también alternancia de colores por fila (incluida Matrix cuando proceda) y estudiar si los temas distinguen ramas/hermanos. No asumir que progresión significa necesariamente interpolación: identificar paletas, ciclos, reglas de profundidad, reinicios, herencia y precedencia frente a clases y estilos explícitos, a partir de ejemplos reales autorizados y fixtures sintéticos. Comparar archivos XMind antes/después de aplicar temas, inspeccionar representación nativa (referencias de tema, estilos, propiedades calculadas o explícitas) y verificar apertura/guardado en Desktop. Diseñar opciones declarativas para aplicar o simular esos patrones, con vista previa y comportamiento determinista; conservar temas originales y propiedades desconocidas sin pérdida silenciosa. Mantener el algoritmo independiente de AstroXmind y reutilizar su motor de estilos cuando corresponda. Investigación y desarrollo aplazados: no bloquean TS-CORE-04 ni el códec básico; no se ha investigado ni implementado todavía.

## Cierre TS-CORE-01

Siete documentos copiados y comprobados individualmente por contenido y SHA de blob en commit [73d445f](https://github.com/PabloGonzalezRuiz/xmind-md-ts/commit/73d445fbb9cf59698065ff3105b654c6ad933d2f). Documentación de AstroXmind sincronizada en [1c9e35d](https://github.com/PabloGonzalezRuiz/AstroXmind/commit/1c9e35dac4677e54b9562d5792279047b2fe971f) (9 archivos); Python main en [efb4f4c](https://github.com/PabloGonzalezRuiz/xmind-md/commit/efb4f4cfa4a27911f6c032613655b4c0746fc866) (5 archivos). Se verificaron los documentos de continuidad de ambos. Las ramas de referencia Python y main TS no se fusionaron ni modificaron; los enlaces fijados a 73d445f son instantáneas de procedencia, consultar la rama activa para futuras actualizaciones. No se transfirieron binarios ni datos privados. No se ejecutaron nuevas pruebas ni se reparó CI. TS-CORE-02 completada; TS-CORE-03 siguiente.

## Cierre TS-CORE-02

[Informe de verificación](audits/2026-12-02-ts-core-02.md): SHA d215e33, cinco workflows y nueve jobs correctos, 129/129 tests por SO, paquete y preflight correctos. Seguridad y publicación NO-GO pendientes. Siguiente TS-CORE-03.

## Cierre TS-CORE-03

[Inventario de 21 capacidades y responsabilidades](audits/2026-12-02-ts-core-03.md). G0.4–G0.6 documentados a nivel de diseño; no se ha portado código. Siguiente TS-CORE-04. Fases 09 y 10 añadidas por decisión del usuario; seguridad final aplazada, publicación sigue NO-GO.

## Reanudación histórica (TS-CORE-02, ya ejecutada)
TS-CORE-02: revisar fallo Lint en run 43584479145; inspección estática apunta a process, Buffer, console en scripts/probe-xmind-generator.js; confirmar mensajes exactos antes del parche. Verificar CI, distribución y preflight en SHA nuevo. No asumir que una auditoría de dependencias exitosa elimina vulnerabilidades. No resolver otros problemas a ciegas.

## Decisión de alcance: convergencia unidireccional
Convergencia unidireccional (decisión del usuario, 2026-12-02): Python → TypeScript. Python queda como referencia de solo lectura y baseline de conformidad. No modificar su código, esquema, parser, dependencias, CI ni ramas. Implementar en TS las capacidades útiles de Python y preservar las fortalezas de TS. Adaptadores de entrada Python histórico → TS candidato y TS histórico → TS candidato; no se exige retorno al IR Python ni paridad de motores. Se mantiene la reversibilidad XMind ↔ PMD. Registrar mejoras TS → Python como backlog futuro, sin implementarlas ni exigirlas para el cierre.
C16: migración de entrada hacia TS, equivalencia semántica y detección de pérdidas. No requiere adaptación inversa a Python.
