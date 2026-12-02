import { equalData as isDeepStrictEqual } from '../core/equality.js';
import { buildPmdCandidate } from './candidate-builder.js';
import { validatePmdCandidateStructure } from './candidate-validation.js';
import {
  PmdConvergenceError,
  type PmdConvergenceResult,
  type PmdCandidateCoverage,
} from './candidate-types.js';
import type { PmdParserOptions } from './draft.js';

/** Explicit PMD entry point into the shared convergent envelope. Legacy parser/CLI unchanged. */
export function parsePmdConvergent(
  source: string,
  sourcePath = '<memory>',
  options: PmdParserOptions = {},
): PmdConvergenceResult {
  const { draft, candidate, traces } = buildPmdCandidate(source, sourcePath, options);
  const validation = validatePmdCandidateStructure(candidate);
  if (!validation.valid)
    throw new PmdConvergenceError('PMD_CANDIDATE_INVALID', validation.diagnostics);
  const coverage: PmdCandidateCoverage[] = [];
  const check = (s: string, d: string, expected: unknown, actual: unknown, transformed = false) =>
    coverage.push({
      source: s,
      destination: d,
      status: isDeepStrictEqual(expected, actual)
        ? transformed
          ? 'transformed'
          : 'equal'
        : 'mismatch',
    });
  function walk(s: string, d: string, expected: unknown, actual: unknown): void {
    if (Array.isArray(expected) && expected.length && Array.isArray(actual)) {
      check(`${s}.length`, `${d}.length`, expected.length, actual.length);
      expected.forEach((value, i) => walk(`${s}[${i}]`, `${d}[${i}]`, value, actual[i]));
      return;
    }
    if (
      expected &&
      typeof expected === 'object' &&
      !Array.isArray(expected) &&
      Object.keys(expected).length &&
      actual &&
      typeof actual === 'object' &&
      !Array.isArray(actual)
    ) {
      const e = expected as Record<string, unknown>,
        a = actual as Record<string, unknown>;
      check(`${s}.keys`, `${d}.keys`, Object.keys(e).sort(), Object.keys(a).sort());
      for (const [key, value] of Object.entries(e))
        walk(`${s}.${key}`, `${d}.${key}`, value, a[key]);
      return;
    }
    check(s, d, expected, actual);
  }
  const normalized = draft.normalized;
  check(
    'normalized.document.id',
    'candidate.documentId',
    normalized.document.id,
    candidate.documentId,
  );
  check(
    'normalized.document.title',
    'candidate.document.title',
    normalized.document.title,
    candidate.document.title,
  );
  check(
    'normalized.document.source',
    'candidate.document.source',
    normalized.document.source,
    candidate.document.source,
  );
  walk(
    'normalized.document.declarations',
    'candidate.document.metadata',
    normalized.document.declarations,
    candidate.document.metadata,
  );
  walk('normalized.sheet', 'candidate.sheets[0]', normalized.sheet, candidate.sheets[0]);
  walk('normalized.assets', 'candidate.assets', normalized.assets, candidate.assets);
  check(
    'normalized.inheritance',
    'candidate.styleDefinitions.inheritance',
    normalized.inheritance,
    candidate.styleDefinitions.inheritance,
  );
  check(
    'normalized.catalog.id',
    'candidate.styleDefinitions.catalog.id',
    normalized.catalog?.id,
    candidate.styleDefinitions.catalog?.id,
  );
  check(
    'normalized.catalog.version',
    'candidate.styleDefinitions.catalog.version',
    normalized.catalog?.version,
    candidate.styleDefinitions.catalog?.version,
  );
  for (const [i, style] of draft.effectiveStyles.entries()) {
    const record = candidate.styleRecords[i]!;
    check(
      `effectiveStyles[${i}].topicId`,
      `candidate.styleRecords[${i}].id`,
      style.topicId,
      record.id,
    );
    walk(
      `effectiveStyles[${i}].layers`,
      `candidate.styleRecords[${i}].layers`,
      traces.get(style.topicId),
      record.layers,
    );
    for (const [key, value] of Object.entries(style.values)) {
      let actual: unknown = record.values;
      for (const part of key.split('.'))
        actual =
          actual && typeof actual === 'object'
            ? (actual as Record<string, unknown>)[part]
            : undefined;
      check(
        `effectiveStyles[${i}].values[${key}]`,
        `candidate.styleRecords[${i}].values.${key}`,
        value,
        actual,
        true,
      );
    }
    for (const [key, value] of Object.entries(style.provenance)) {
      const actual = record.provenance.find((entry) => entry.path.join('.') === key);
      check(
        `effectiveStyles[${i}].provenance[${key}]`,
        `candidate.styleRecords[${i}].provenance.${key}`,
        `${value.layer}:${value.sourceId}`,
        actual?.source,
        true,
      );
    }
  }
  if (coverage.some((entry) => entry.status === 'mismatch'))
    throw new PmdConvergenceError(
      'PMD_CANDIDATE_GAPS',
      coverage.filter((entry) => entry.status === 'mismatch'),
    );
  return { candidate, coverage };
}
