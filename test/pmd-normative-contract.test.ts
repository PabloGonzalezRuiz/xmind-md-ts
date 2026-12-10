import { describe, expect, it } from 'vitest';
import { parsePmdDraft } from '../src/pmd/index.js';
import { parsePmdConvergent, validatePmdConvergentCandidate } from '../src/index.js';

const source = [
  '---',
  'pmd_version: "1.0.0"',
  'id: documento',
  '---',
  '# Raíz',
  '',
  ':::pmd',
  'id: tema-a',
  'labels: [Estudio]',
  'markers:',
  '  - group: priority',
  '    value: 1',
  'task:',
  '  progress: 50',
  '  due_date: "2027-01-15"',
  'links:',
  '  - kind: topic',
  '    target: tema-b',
  ':::',
  '## Tema A',
  '',
  '[Consultar B](topic:tema-b)',
  '',
  ':::pmd-note',
  'Nota de ejemplo.',
  ':::',
  '',
  ':::pmd',
  'id: tema-b',
  ':::',
  '## Tema B',
  '',
].join('\n');

describe('Normative PMD synthetic conformance D01–D06', () => {
  it('accepts annotations, task, note and forward reference', () => {
    const { candidate } = parsePmdConvergent(source);
    expect(validatePmdConvergentCandidate(candidate).valid).toBe(true);
    const topic = candidate.sheets[0].root.children[0]!;
    expect(topic.id).toBe('tema-a');
    expect(topic.links).toMatchObject([{ kind: 'topic', target: 'tema-b' }]);
    expect(candidate.pmdSource.text).toBe(source);
  });

  it.each([
    ['progress: 50', 'progress: 101', 'PMD_ANNOTATION'],
    ['progress: 50', 'progress: 1.5', 'PMD_ANNOTATION'],
    ['"2027-01-15"', '"2027-02-30"', 'PMD_ANNOTATION'],
    ['"2027-01-15"', '2027-01-15', 'PMD_YAML_DATE'],
    ['target: tema-b', 'target: missing', 'PMD_CONTENT_REFERENCE'],
    ['value: 1', 'value: {nested: 1}', 'PMD_ANNOTATION'],
    ['id: tema-b', 'id: tema-a', 'PMD_DUPLICATE_ID'],
    ['## Tema B', '# Tema B', 'PMD_ROOT'],
    ['pmd_version: "1.0.0"', 'pmd_version: "2.0.0"', 'PMD_VERSION'],
  ])('rejects %s replaced with %s (%s)', (before, after, code) => {
    expect(() => parsePmdDraft(source.replace(before, after))).toThrow(
      expect.objectContaining({ code }),
    );
  });
});
