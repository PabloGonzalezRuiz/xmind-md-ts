import defaultCatalog from '../../spec/legacy/python-style-catalog.json' with { type: 'json' };
import { buildPmdDraft, type PmdDraft, type PmdParserOptions } from './draft.js';
import type { PmdNormalizedTopic } from './document.js';
import type { PmdStyleTraceLayer } from './style-resolution.js';
import { jsonObject, nestStyleValues, sourceDigest } from './candidate-json.js';
import { PmdConvergenceError, type PmdConvergentCandidate } from './candidate-types.js';

export function buildPmdCandidate(
  source: string,
  sourcePath: string,
  options: PmdParserOptions,
): {
  draft: PmdDraft;
  candidate: PmdConvergentCandidate;
  traces: Map<string, PmdStyleTraceLayer[]>;
} {
  if (typeof source !== 'string' || typeof sourcePath !== 'string')
    throw new PmdConvergenceError('PMD_SOURCE_TYPE', null);
  const catalog = options.catalog === undefined ? undefined : jsonObject(options.catalog);
  const safeOptions = catalog === undefined ? {} : { catalog };
  const traces = new Map<string, PmdStyleTraceLayer[]>();
  const draft = buildPmdDraft(source, sourcePath, safeOptions, traces);
  const normalized = draft.normalized;
  const paths = new Map<string, string>();
  function visit(topic: PmdNormalizedTopic, path: string): void {
    paths.set(topic.id, path);
    topic.children.forEach((child, i) => visit(child, `${path}.children[${i}]`));
  }
  visit(normalized.sheet.root, '$.sheets[0].root');
  const candidate: PmdConvergentCandidate = {
    profile: 'convergence-style-draft',
    origin: 'pmd-1.0',
    documentId: normalized.document.id,
    document: {
      title: normalized.document.title,
      source: normalized.document.source,
      metadata: normalized.document.declarations,
    },
    sheets: [normalized.sheet],
    assets: normalized.assets,
    styleDefinitions: {
      inheritance: normalized.inheritance,
      ...(normalized.catalog
        ? { catalog: { ...normalized.catalog, data: jsonObject(catalog ?? defaultCatalog) } }
        : {}),
    },
    styleRecords: draft.effectiveStyles.map((style) => ({
      id: style.topicId,
      target: 'topic',
      path: paths.get(style.topicId)!,
      layers: traces.get(style.topicId)!,
      values: nestStyleValues(style.values),
      provenance: Object.entries(style.provenance).map(([path, value]) => ({
        path: path.split('.'),
        source: `${value.layer}:${value.sourceId}`,
      })),
    })),
    styleDiagnostics: [],
    pmdSource: { format: 'pmd', path: sourcePath, text: source, sha256: sourceDigest(source) },
  };
  return { draft, candidate: jsonObject(candidate) as unknown as PmdConvergentCandidate, traces };
}
