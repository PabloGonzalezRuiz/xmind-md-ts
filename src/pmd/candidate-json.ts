import { createHash } from 'node:crypto';
import type { JsonValue } from '../../spec/ir-v1.types.js';
import { PmdConvergenceError, type PmdJsonObject } from './candidate-types.js';

export function sourceDigest(source: string): string {
  return createHash('sha256').update(source, 'utf8').digest('hex');
}

/** Copy only JSON data, rejecting lossy implicit coercions and bounding recursion. */
export function copyJson(value: unknown): JsonValue {
  const active = new Set<object>();
  let count = 0;
  function visit(v: unknown, depth: number): JsonValue {
    if (++count > 1_000_000 || depth > 200)
      throw new PmdConvergenceError('PMD_CANDIDATE_LIMIT', null);
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (!v || typeof v !== 'object' || active.has(v))
      throw new PmdConvergenceError('PMD_CANDIDATE_JSON', null);
    active.add(v);
    try {
      if (Array.isArray(v)) {
        if (v.length > 1_000_000) throw new PmdConvergenceError('PMD_CANDIDATE_LIMIT', null);
        if (
          Reflect.ownKeys(v).some(
            (k) =>
              k !== 'length' &&
              (typeof k !== 'string' || !/^(0|[1-9]\d*)$/.test(k) || Number(k) >= v.length),
          )
        )
          throw new PmdConvergenceError('PMD_CANDIDATE_JSON', null);
        return Array.from({ length: v.length }, (_, i) => {
          const item = Object.getOwnPropertyDescriptor(v, String(i));
          if (!item || !Object.hasOwn(item, 'value') || !item.enumerable)
            throw new PmdConvergenceError('PMD_CANDIDATE_JSON', null);
          return visit(item.value, depth + 1);
        });
      }
      if (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null)
        throw new PmdConvergenceError('PMD_CANDIDATE_JSON', null);
      return Object.fromEntries(
        Reflect.ownKeys(v).map((k) => {
          const item = Object.getOwnPropertyDescriptor(v, k);
          if (typeof k !== 'string' || !item || !item.enumerable || !Object.hasOwn(item, 'value'))
            throw new PmdConvergenceError('PMD_CANDIDATE_JSON', null);
          if (['__proto__', 'constructor', 'prototype'].includes(k))
            throw new PmdConvergenceError('PMD_CANDIDATE_KEY', k);
          return [k, visit(item.value, depth + 1)];
        }),
      );
    } finally {
      active.delete(v);
    }
  }
  return visit(value, 0);
}

export function jsonObject(value: unknown): PmdJsonObject {
  const cloned = copyJson(value);
  if (!cloned || typeof cloned !== 'object' || Array.isArray(cloned))
    throw new PmdConvergenceError('PMD_CANDIDATE_OBJECT', null);
  return cloned;
}

export function nestStyleValues(values: Record<string, JsonValue>): PmdJsonObject {
  const result: PmdJsonObject = {};
  for (const [key, value] of Object.entries(values)) {
    const path = key.split('.');
    let current = result;
    if (
      path.length < 2 ||
      path.some((p) => !p || ['__proto__', 'constructor', 'prototype'].includes(p))
    )
      throw new PmdConvergenceError('PMD_STYLE_PATH', key);
    for (const segment of path.slice(0, -1)) {
      if (!Object.hasOwn(current, segment)) current[segment] = {};
      const next = current[segment];
      if (!next || typeof next !== 'object' || Array.isArray(next))
        throw new PmdConvergenceError('PMD_STYLE_PATH', key);
      current = next;
    }
    const last = path.at(-1)!;
    if (Object.hasOwn(current, last)) throw new PmdConvergenceError('PMD_STYLE_PATH', key);
    current[last] = value;
  }
  return result;
}
