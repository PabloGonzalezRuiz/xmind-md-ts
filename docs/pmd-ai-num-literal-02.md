# PMD-AI-NUM-LITERAL-02

Base main 9015c22ae6c72e9a0e0f23aada482e8fab5ee876 (0.2.0). Native enumeration source blob 12198a2b6c966bc5c10b61a6f5b3badc68c99e3d matches the pinned 0.1.0 source. Prior AstroXmind PR #204, verified SHA 18f72376ca0bbf18fc34fdb4ee1d6a3e86141af7, CI 48899325366: 10→0 diagnostics, unchanged Eco, tree, folding and bound restoration on Art40/13 A/B.

## Contract
A marked original isolated title with attached descendants and no native counter is a literal. Preserve punctuation, native identity and original marker; do not generate a counter. Accept dotted Arabic, ordinal suffixes, ASCII letters, canonical Roman 1–3999 in consistent case. Single letters including Roman glyphs may be alphabetic labels; not infer a numeric value. Retain ambiguity on leaves (current consumer needs descendants), bare numbers, arbitrary text, invalid multi-character Roman labels. Existing prefix-with-content behavior is unchanged; do not claim validation of every Roman prefix in legacy input. Reject adding an original marker to a native counter with isolated valid literal or existing prefix. Existing mapped marked counter with literal title still reports conflict; unknown native extensions remain unmapped and preserved. Escape terminal Arabic list delimiters. Use indexed parents rather than scanning per topic. No API shape change.

## Tests
New test/native-number-literal.test.ts covers positive branches, ambiguity, leaves, writer conflicts, delimiter escaping, unknown extensions, existing mapped counter and exact unchanged bound restoration. Existing suite remains unchanged. Full repository CI on Linux and Windows includes formatting, lint, version, generated types, typecheck, tests, build, browser and package checks; audit separate. Results pending; no claim of success until logs. No merge or AstroXmind pin change. Desktop acceptance not addressed here.

## Incidencias verificadas de CI

- CI 48901430428 (1dcb46db): Linux y Windows detenidos en Prettier del nuevo test, suite no alcanzada. Auditoría ejecutada: 2 moderadas, 0 altas/críticas/bajas.
- CI 48901704598 (610dd0c): mismo fallo de formato y mismos resultados de auditoría.
- CI 48902671376 (550eebad): diagnóstico temporal imprime salida exacta de Prettier en job Linux 150397433062; ambos sistemas mantienen puerta de formato. Salida recuperada y aplicada íntegramente en d340b2b9; comprobada equivalencia salvo espacios y coma final de llamada. Workflow restaurado en 8432d72f, blob original 9385dd0d841d00de1f672d3d076966bb2fa4d35a. Ninguna aserción modificada.
- Riesgo de dependencias confirmado en los dos primeros CI: xmind (directa) y uuid <11.1.1 (transitiva), GHSA-w5hq-g745-h8pq. npm propone cambio mayor a xmind 0.5.0; no aplicar automáticamente. Auditar aparte. El éxito del job auditor significa generación de informe, no ausencia de vulnerabilidades.
- Pendiente certificar nueva ejecución íntegra Linux/Windows y resultados funcionales. No merge ni cambio de pin.
