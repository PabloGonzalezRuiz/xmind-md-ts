# TS-CORE-04A — Candidate convergence contract (draft, not production schema)
Evidence: [runtime run 46842180744](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46842180744), job 143325301824; baselines 29dd471 / c785633. No version number assigned. Decisions below are engineering proposals, not evidence of implemented support.
| ID | Evidence / conflict | Candidate invariant and acceptance |
|---|---|---|
| U01 | Both automatic IDs change on sibling reorder; Python native export deterministic, TS SDK regenerates | Persist opaque entity IDs independently of structural path, distinguish native IDs, knowledge IDs and occurrences; explicit IDs survive reorder, rename and moves; imported native IDs preserved when legal; generated native IDs deterministic within workbook scope. Never infer identity from title alone. |
| U02 | Python rejects dangling topic link, TS accepts URI topic:missing | Typed internal references must resolve in declared scope; distinguish external URI, file, and unresolved external workbook; diagnostic with source range. |
| U03 | Both cascades agree on explicit color and inherited set; null differs (Python null, TS system reset) | Preserve absent, explicit null, reset and inherit as distinct operations; legacy adapters retain original semantics; resolved styles derived, provenance per property; no coercion of unknown native style. |
| U04 | Python PMD TreeTable works, TS does not | Typed treeTable descriptor references direct children exactly once, including nested structures; matrix distinct descriptor with stable column identity and label association, no positional inference. |
| U05 | Python annotation IDs, typed markers and tasks; TS strict rejects tested directive | Keep typed annotations with ID, marker group/value and native resource reference; retain legacy TS strings via adapter; test individual labels/markers separately from task syntax. |
| U06 | Both reject missing image resource and deduplicate tested URI | Typed asset registry with URI/path, hash, byte size, kind, mime; dedup only under defined identity policy, preserve per-use metadata. |
| U07 | Both represent relationships, boundaries, summaries | Preserve typed references, native grouping and special summary nodes; validate contiguous siblings before native export; distinguish membership from geometry. |
| U08 | Both retain tested extension in IR | Namespaced opaque payload, exact types and order; unsupported export rejects or explicitly reports loss; unknown native references not rewritten blindly. |
| U09 | Python accepts tested heading gap, TS rejects | Preserve legacy grammar modes; new PMD grammar explicit, no silent reparenting. |
| U10 | Both retain rich content differently | Ordered recursive blocks and runs, list start, table alignment/spans, equations and raw payload; map provenance and typed links; test normalization and loss diagnostics. |
| U11 | Single sheet in both | Workbook with multiple sheets and native envelope separate from neutral IR; preserve unknown archive entries, no deletion by absence. |
| U12 | TS provenance and defaults, Python typed notes and layout | Keep TS style resolution infrastructure; add distinct note/annotation targets and semantic roles independent of style classes and layout; test theme precedence in Desktop later. |

## Direction of convergence
Convergencia unidireccional (decisión del usuario, 2026-12-02): Python → TypeScript. Python queda como referencia de solo lectura y baseline de conformidad. No modificar su código, esquema, parser, dependencias, CI ni ramas. Implementar en TS las capacidades útiles de Python y preservar las fortalezas de TS. Adaptadores de entrada Python histórico → TS candidato y TS histórico → TS candidato; no se exige retorno al IR Python ni paridad de motores. Se mantiene la reversibilidad XMind ↔ PMD. Registrar mejoras TS → Python como backlog futuro, sin implementarlas ni exigirlas para el cierre.

## Future Python backlog (deferred)
- Property-level style provenance and explicit reset semantics.
- Structured diagnostics and source columns.
- Ordered-list starts, table alignments and recursive quotations.
- Persistent identity and future native codec capabilities, after TS validation.

## Sequence and gates
1. Freeze baseline behavior and add semantic assertions for observed differences, negative diagnostics and style semantics.
2. Specify canonical schema and typed entities with migration adapters for both historical IRs; no version bump until compatibility contract is agreed.
3. Build executable inbound migration fixtures from both historical IRs into TS, explicit unsupported reports and semantic equivalence, then port PMD grammar. Preserve 129 TS regressions; Python 206 passed / 2 skipped baseline.
4. Native ZIP codec, Matrix, multi-sheet and Desktop round-trip are later gates (TS-CORE-06/07). Repeated export is not round-trip. No release or AstroXmind data changes.
