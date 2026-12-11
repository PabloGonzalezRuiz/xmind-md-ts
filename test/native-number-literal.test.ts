import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  applyNativeOriginalEnumeration,
  exportNativeTreeTablePmd,
  projectNativeEnumerationTreeTable,
  readNativeXMind,
  restoreNativeTreeTablePmd,
} from '../src/core-api.js';

function fixture(title: string, branch: boolean, pattern?: string) {
  return zipSync({
    'content.json': strToU8(
      JSON.stringify([
        {
          id: 's',
          rootTopic: {
            id: 'r',
            title: 'Artículo',
            structureClass: 'org.xmind.ui.treetable.toptitle',
            children: {
              attached: [
                {
                  id: 'a',
                  title,
                  ...(branch ? { children: { attached: [{ id: 'b', title: 'Literal' }] } } : {}),
                  ...(pattern
                    ? {
                        extensions: [
                          { provider: 'org.xmind.ui.numbering', content: { pattern } },
                        ],
                      }
                    : {}),
                },
              ],
            },
          },
        },
      ]),
    ),
    'metadata.json': strToU8('{}'),
    'manifest.json': strToU8('{"file-entries":{"content.json":{},"metadata.json":{}}}'),
  });
}

const project = (bytes: Uint8Array) => projectNativeEnumerationTreeTable(bytes, 's', 'r');
const mark = (bytes: Uint8Array) => applyNativeOriginalEnumeration(bytes, project(bytes), ['a']);

describe('PMD-AI-NUM-LITERAL-02', () => {
  it.each(['1.', '2)', '1.2.', '1.º', '2.ª', 'a)', 'Z.', 'IV.', 'xiv)', 'MMMCMXCIX.'])(
    'preserves isolated branch label %s without generating a counter',
    (title) => {
      const source = fixture(title, true);
      const marked = mark(source);
      const result = project(marked);
      expect(result.diagnostics).toEqual([]);
      expect(result.topics[1]).toMatchObject({ title, original: true });
      expect(result.topics[1]?.numbering).toBeUndefined();
      expect(result.markdown).toContain('[numberingOrigin=original; numbering=none]');
      expect(
        readNativeXMind(marked).sheets[0]?.topics.map((t) => [t.id, t.parentIndex, t.title]),
      ).toEqual(readNativeXMind(source).sheets[0]?.topics.map((t) => [t.id, t.parentIndex, t.title]));
      const pmd = exportNativeTreeTablePmd(marked, 's', 'r');
      expect(restoreNativeTreeTablePmd(marked, pmd.pmd)).toEqual(marked);
    },
  );

  it.each(['1', 'Texto', 'IIII.', 'VX.', 'IC.', 'MMMM.', 'iV.'])(
    'retains ambiguity for %s',
    (title) => {
      expect(project(mark(fixture(title, true))).diagnostics).toEqual([
        { id: 'a', code: 'ENUM_AMBIGUOUS_PREFIX' },
      ]);
    },
  );

  it.each(['1.', 'IV.', 'a)', '1.º'])('retains the leaf diagnostic for %s', (title) => {
    expect(project(mark(fixture(title, false))).diagnostics).toEqual([
      { id: 'a', code: 'ENUM_AMBIGUOUS_PREFIX' },
    ]);
  });

  it.each(['1.', 'IV.', 'a)', '1.º'])('blocks adding an original marker to a counter %s', (title) => {
    const source = fixture(title, true, 'numeral-arabic');
    expect(() => mark(source)).toThrow('ENUM_COUNTER_CONFLICT');
  });

  it('escapes a bare Arabic list delimiter and leaves ordinary unmarked labels unmarked', () => {
    const source = fixture('1.', true);
    expect(project(source).markdown).toContain('1\\. [numbering=none]');
    expect(project(mark(source)).markdown).toContain(
      '1\\. [numberingOrigin=original; numbering=none]',
    );
  });

  it('keeps an unknown counter diagnostic and the raw extension', () => {
    const source = fixture('1.', true, 'unknown-native');
    const before = project(source);
    expect(before.diagnostics).toEqual([{ id: 'a', code: 'ENUM_NATIVE_UNMAPPED' }]);
    expect(before.topics[1]?.numbering?.content).toEqual({ pattern: 'unknown-native' });
    expect(() => mark(source)).toThrow('ENUM_COUNTER_CONFLICT');
  });

  it('keeps ordinary marked native counters supported', () => {
    const source = fixture('Texto', true, 'numeral-arabic');
    const result = project(mark(source));
    expect(result.diagnostics).toEqual([]);
    expect(result.markdown).toContain('1\\. Texto [numberingOrigin=original; numbering=none]');
  });
});
