import type { JsonValue } from '../../spec/ir-v1.types.js';
import type { PmdNormalizedDocument } from './document.js';
import type { PmdStyleTraceLayer } from './style-resolution.js';

export type PmdJsonObject = Record<string, JsonValue>;
export interface PmdCandidateStyleRecord {
  id: string;
  target: 'topic';
  path: string;
  layers: PmdStyleTraceLayer[];
  values: PmdJsonObject;
  provenance: { path: string[]; source: string }[];
}

/** Origin-specific companion of the existing convergent draft, not a released IR version. */
export interface PmdConvergentCandidate {
  profile: 'convergence-style-draft';
  origin: 'pmd-1.0';
  documentId: string;
  document: { title: string; source: string; metadata: PmdJsonObject };
  sheets: [PmdNormalizedDocument['sheet']];
  assets: PmdNormalizedDocument['assets'];
  styleDefinitions: {
    inheritance: 'catalog' | 'none';
    catalog?: { id: string; version: string; data: PmdJsonObject };
  };
  styleRecords: PmdCandidateStyleRecord[];
  styleDiagnostics: [];
  pmdSource: { format: 'pmd'; path: string; text: string; sha256: string };
}

export interface PmdCandidateDiagnostic {
  code: string;
  path: string;
  message: string;
}
export interface PmdCandidateValidationResult {
  valid: boolean;
  diagnostics: PmdCandidateDiagnostic[];
}
export interface PmdCandidateCoverage {
  source: string;
  destination: string;
  status: 'equal' | 'transformed' | 'mismatch';
}
export interface PmdConvergenceResult {
  candidate: PmdConvergentCandidate;
  coverage: PmdCandidateCoverage[];
}

export class PmdConvergenceError extends Error {
  constructor(
    public readonly code: string,
    public readonly details: unknown,
  ) {
    super(code);
    this.name = 'PmdConvergenceError';
  }
}
