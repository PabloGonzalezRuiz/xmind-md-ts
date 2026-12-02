import { createRequire } from 'node:module';

import type { AnySchema } from 'ajv2020';

import { auditFields } from '../../research/ir-comparison/convergence/loss-audit.js';
import { migrateStyles } from '../../research/ir-comparison/convergence/styles.js';
import type { StyledCandidate } from '../../research/ir-comparison/convergence/styles.js';
import candidateSchema from '../../research/ir-comparison/convergence/styles.schema.json' with { type: 'json' };
import pythonSchema from '../../spec/legacy/python-ir.schema.json' with { type: 'json' };
import type { IrDocument, JsonValue } from '../../spec/ir-v1.types.js';
import { resolveIrStyles } from '../styles/style-engine.js';
import { validateIrDocumentComplete } from '../validation/complete-validator.js';

type JsonObject = Record<string, JsonValue>;
type Validate = ((value: unknown) => boolean) & { errors?: unknown };
interface Validator {
  compile(schema: AnySchema): Validate;
}

const require = createRequire(import.meta.url);
const Ajv = require('ajv2020/dist/2020.js') as new (options: object) => Validator;
const addFormats = require('ajv-formats') as (validator: Validator) => void;

let legacyValidators: { python: Validate; candidate: Validate } | undefined;

function validators() {
  if (!legacyValidators) {
    // Historical Python schema has open objects and conditional schemas; do not coerce data.
    const ajv = new Ajv({
      strict: false,
      allErrors: true,
      validateFormats: true,
      coerceTypes: false,
      removeAdditional: false,
      useDefaults: false,
    });
    addFormats(ajv);
    legacyValidators = {
      python: ajv.compile(pythonSchema as AnySchema),
      candidate: ajv.compile(candidateSchema as AnySchema),
    };
  }
  return legacyValidators;
}

export const CONVERGENCE_PROFILE = 'convergence-style-draft' as const;

export interface ConvergenceOptions {
  allowSnapshotOnly?: boolean;
}

export interface ConvergenceResult {
  candidate: StyledCandidate;
  coverage: ReturnType<typeof auditFields>;
}

export class ConvergenceError extends Error {
  constructor(
    public readonly code: string,
    public readonly details: unknown,
  ) {
    super(code);
    this.name = 'ConvergenceError';
  }
}

function jsonObject(input: unknown): JsonObject {
  let count = 0;
  const seen = new Set<object>();

  function visit(value: unknown, depth: number): JsonValue {
    if (++count > 1_000_000 || depth > 200) {
      throw new ConvergenceError('IR_INPUT_LIMIT', null);
    }
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value !== 'object' || value === null || seen.has(value)) {
      throw new ConvergenceError('IR_INPUT_NOT_JSON', null);
    }
    seen.add(value);
    try {
      if (Array.isArray(value)) {
        const result: JsonValue[] = [];
        for (let i = 0; i < value.length; i++) result.push(visit(value[i], depth + 1));
        return result;
      }
      const proto: unknown = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) {
        throw new ConvergenceError('IR_INPUT_NOT_JSON', null);
      }
      return Object.fromEntries(
        Object.entries(value).map(([key, child]) => {
          if (['__proto__', 'constructor', 'prototype'].includes(key)) {
            throw new ConvergenceError('IR_INPUT_RESERVED_KEY', key);
          }
          return [key, visit(child, depth + 1)];
        }),
      );
    } finally {
      seen.delete(value);
    }
  }

  const result = visit(input, 0);
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new ConvergenceError('IR_INPUT_NOT_OBJECT', null);
  }
  return result;
}

/** Opt-in inbound draft. Does not replace IR v1, CLI, or native exporters. */
export function importConvergentIr(
  input: unknown,
  options: ConvergenceOptions = {},
): ConvergenceResult {
  const source = jsonObject(input);
  const python = source.ir_version === '1.0.0' || source.ir_version === '1.1.0';
  if (
    (python && Object.hasOwn(source, 'irVersion')) ||
    (!python && (source.irVersion !== '1.0.0' || Object.hasOwn(source, 'ir_version')))
  ) {
    throw new ConvergenceError('IR_SOURCE_VERSION', null);
  }
  const checks = validators();
  if (python) {
    if (!checks.python(source)) {
      throw new ConvergenceError('IR_SOURCE_SCHEMA', checks.python.errors);
    }
  } else {
    const validation = validateIrDocumentComplete(source);
    if (!validation.valid) {
      throw new ConvergenceError('IR_SOURCE_VALIDATION', validation.diagnostics);
    }
  }

  let candidate: StyledCandidate;
  try {
    candidate = migrateStyles(source, (value) => {
      const resolved = resolveIrStyles(value as unknown as IrDocument);
      return {
        styles: resolved.styles,
        diagnostics: resolved.diagnostics.map((diagnostic) => ({ ...diagnostic })),
      };
    });
  } catch (error) {
    throw new ConvergenceError('IR_MIGRATION_FAILED', String(error));
  }

  if (!checks.candidate(candidate)) {
    throw new ConvergenceError('IR_CANDIDATE_SCHEMA', checks.candidate.errors);
  }
  if (candidate.styleDiagnostics.length) {
    throw new ConvergenceError('IR_STYLE_DIAGNOSTICS', candidate.styleDiagnostics);
  }
  const coverage = auditFields(source, candidate as unknown as JsonObject);
  const gaps = coverage.filter(
    (entry) =>
      entry.status === 'missing' ||
      entry.status === 'mismatch' ||
      (entry.status === 'snapshotOnly' && !options.allowSnapshotOnly),
  );
  if (gaps.length) throw new ConvergenceError('IR_CANONICAL_GAPS', gaps);
  return { candidate, coverage };
}
