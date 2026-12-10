# PMD → convergent IR (internal candidate)

Status: TS-CORE-04C.5. This is an opt-in internal contract, not a released IR version or a native XMind converter.

## Entry point

`parsePmdConvergent(source, sourcePath?, { catalog? })` accepts PMD 1.0.0, validates syntax, content and declarations, resolves the PMD catalog and assembles the convergent candidate. It returns `{ candidate, coverage }`. The historical `parseMarkdown`, `importConvergentIr`, CLI, IR v1 schemas and native exporters retain their contracts. The package remains private; TS-CORE-05 exposes the portable API described in [core-api.md](core-api.md).

From a checkout, after `npm ci` and `npm run build`:

```js
import { parsePmdConvergent, validatePmdConvergentCandidate } from 'xmind-md-ts';

const source = '---\npmd_version: "1.0.0"\n---\n# Root\n';
const { candidate, coverage } = parsePmdConvergent(source, 'maps/example.pmd.md');
const saved = JSON.stringify(candidate);
const validation = validatePmdConvergentCandidate(JSON.parse(saved));
if (!validation.valid) throw Error(JSON.stringify(validation.diagnostics));
```

The compiled entry is an internal integration point and is tested from a clean installed package. The same candidate can be read from JSON; no file is written by these functions. Input YAML/Markdown diagnostics retain their existing code/line; candidate validation failures identify a candidate path.

## Common envelope, explicit origin

| Field | PMD meaning |
|---|---|
| `profile` | `convergence-style-draft`, the existing candidate family |
| `origin` | `pmd-1.0`; historical Python/TypeScript origins keep their own validation |
| `documentId`, `document` | Document identity, title, source and exact authored declarations |
| `sheets`, `assets` | Canonical tree, content, links, annotations, TreeTable, groups and referenced assets |
| `styleDefinitions` | Catalog identity, exact JSON catalog and inheritance mode (when bound) |
| `styleRecords` | Per-topic ordered operations, nested effective values, and winning property provenance |
| `pmdSource` | Exact PMD text, source path and UTF-8 SHA-256 for reproducibility |
| `styleDiagnostics` | Empty for a successfully validated candidate; unsupported/error input fails explicitly |

The companion schema `spec/pmd-convergent.schema.json` uses the sheet, asset and style-record definitions from `research/ir-comparison/convergence/styles.schema.json` (register this schema as `urn:xmind-md:convergence-style-draft` before compiling externally). The compiled package retains both schemas. The historical source schemas are not modified; the candidate list-start constraint is extended to allow zero, a valid Markdown ordered-list start, without silently renumbering.

## Validation and coverage

- Schema check and global entity identity, topic references, resource uses, TreeTable membership and group range checks.
- PMD style operations are `set` and `reset`, with ordered layers and provenance. The validator independently replays the operation trace and checks its effective values and winning layer. A reset without a catalog default leaves the value absent but retains provenance.
- `validatePmdConvergentCandidate` also reparses the retained source with the retained catalog and compares the candidate. A changed canonical title or content cannot pass merely because its shape is valid. The digest is an integrity aid, not authentication.
- `coverage` maps normalized draft fields and style values to explicit candidate paths. It is not a claim that the source snapshot alone proves preservation; the differential laboratory separately compares Python semantics and tests losses. No snapshot-only coverage is accepted.

## Boundaries

Only the existing PMD profile is supported here, not arbitrary Markdown variants, rich native XMind resources or actual XMind Desktop appearance. Asset URIs and per-use metadata are preserved, not fetched or embedded. PMD relationship/group visual declarations are retained; the effective style engine currently resolves topics, not native appearance. No multi-sheet import/export, native ZIP codec, external publication or AstroXmind data changes. These remain separate roadmap phases.
