import { describe, expect, it } from 'vitest';

import { ConvergenceError, importConvergentIr, parseMarkdown } from '../src/index.js';

describe('opt-in convergent IR integration', () => {
  it('imports actual Markdown parser output without changing the existing contract', () => {
    const source = parseMarkdown('# Root\n\n## Child\n\nText **bold**.');
    const before = JSON.stringify(source);
    const result = importConvergentIr(source);
    expect(result.candidate.profile).toBe('convergence-style-draft');
    expect(result.candidate.sheets[0]?.root.children[0]?.title).toBe('Child');
    expect(result.coverage.every((row) => ['equal', 'transformed'].includes(row.status))).toBe(
      true,
    );
    expect(JSON.stringify(source)).toBe(before);
    expect(source.irVersion).toBe('1.0.0');
  });

  it('rejects invalid source versions and incomplete documents', () => {
    expect(() => importConvergentIr({ irVersion: '99' })).toThrow(ConvergenceError);
    expect(() => importConvergentIr({ ir_version: '1.1.0' })).toThrow('IR_SOURCE_SCHEMA');
    expect(() => importConvergentIr({ irVersion: '1.0.0' })).toThrow('IR_SOURCE_VALIDATION');
  });

  it('rejects non-JSON input', () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(() => importConvergentIr(cyclic)).toThrow('IR_INPUT_NOT_JSON');
    expect(() => importConvergentIr(JSON.parse('{"__proto__":{}}'))).toThrow(
      'IR_INPUT_RESERVED_KEY',
    );
  });
});
