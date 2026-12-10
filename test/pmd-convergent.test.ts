import { describe, expect, it } from 'vitest';
import {
  parseMarkdown,
  importConvergentIr,
  parsePmdConvergent,
  validatePmdConvergentCandidate,
  PmdConvergenceError,
} from '../src/index.js';
import { parsePmdDraft } from '../src/pmd/index.js';

const source =
  '---\npmd_version: "1.0.0"\nid: study\ncatalog: {id: xmind-md.study, version: "1.0.0"}\n---\n:::pmd\nid: root\nrole: legal.document_title\nstructure: {type: tree_table, rows: [{cells: [a, b]}]}\n:::\n# Root\n\n[Target](topic:b)\n\n![Image](assets/a.png)\n\n:::pmd\nid: a\nstyle_overrides: {topic: {text: {font_size: 19}}}\n:::\n## A\n:::pmd-note\nNote **bold**.\n:::\n:::pmd\nid: b\nstyle_overrides: {topic: {fill: {color: null}}}\n:::\n## B\n:::pmd-boundary\nid: bd\ntopics: [a, b]\n:::\n';
const build = () => parsePmdConvergent(source, 'maps/example.pmd.md').candidate;

describe('04C.5 integrated PMD candidate', () => {
  it('uses the shared envelope, retains exact source and independently projected fields', () => {
    const result = parsePmdConvergent(source, 'maps/example.pmd.md');
    const draft = parsePmdDraft(source, 'maps/example.pmd.md');
    expect(result.candidate).toMatchObject({
      profile: 'convergence-style-draft',
      origin: 'pmd-1.0',
      documentId: 'study',
      document: { title: 'Root', source: 'maps/example.pmd.md' },
      pmdSource: { format: 'pmd', text: source },
    });
    expect(result.candidate.sheets[0]).toEqual(draft.normalized.sheet);
    expect(result.candidate.assets).toEqual(draft.normalized.assets);
    expect(result.coverage.length).toBeGreaterThan(100);
    expect(result.coverage.every((row) => ['equal', 'transformed'].includes(row.status))).toBe(
      true,
    );
    expect(result.candidate.styleDefinitions.catalog?.data.catalog_id).toBe('xmind-md.study');
    expect(build()).toEqual(result.candidate);
    expect(validatePmdConvergentCandidate(JSON.parse(JSON.stringify(result.candidate)))).toEqual({
      valid: true,
      diagnostics: [],
    });
  });
  it('retains the complete style trace, winner provenance and reset operation', () => {
    const c = build();
    const b = c.styleRecords.find((r) => r.id === 'b')!;
    expect(b.values).toMatchObject({
      topic: { text: { font_size: 19 }, fill: { color: '#FFFFFF' } },
    });
    expect(b.layers).toContainEqual({
      source: 'local_override:b',
      operations: [{ path: ['topic', 'fill', 'color'], action: 'reset' }],
    });
    expect(b.provenance).toContainEqual({
      path: ['topic', 'text', 'font_size'],
      source: 'first_child:a',
    });
    expect(b.provenance).toContainEqual({
      path: ['topic', 'fill', 'color'],
      source: 'local_override:b',
    });
  });
  it('validates independently altered candidates, rejecting semantic drift and structural loss', () => {
    const changes: [string, (c: ReturnType<typeof build>) => void][] = [
      [
        'PMD_CANDIDATE_SOURCE_MISMATCH',
        (c) => {
          c.sheets[0].root.title = 'Changed';
        },
      ],
      [
        'PMD_CANDIDATE_REFERENCE',
        (c) => {
          c.sheets[0].root.links.push({ id: 'bad', kind: 'topic', target: 'missing' });
        },
      ],
      [
        'PMD_CANDIDATE_TREE_TABLE',
        (c) => {
          c.sheets[0].root.structure!.rows = [['a', 'a']];
        },
      ],
      [
        'PMD_CANDIDATE_RESOURCES',
        (c) => {
          c.sheets[0].root.resources.images = [];
        },
      ],
      [
        'PMD_CANDIDATE_STYLE_VALUES',
        (c) => {
          c.styleRecords[0]!.values = {};
        },
      ],
      [
        'PMD_CANDIDATE_STYLE_PROVENANCE',
        (c) => {
          c.styleRecords[0]!.provenance = [];
        },
      ],
      [
        'PMD_CANDIDATE_SOURCE_DIGEST',
        (c) => {
          c.pmdSource.text += '\n';
        },
      ],
      [
        'PMD_CANDIDATE_GROUP',
        (c) => {
          c.sheets[0].boundaries[0]!.nativeRangeStatus = 'requiresReview';
        },
      ],
    ];
    for (const [code, mutate] of changes) {
      const c = build();
      mutate(c);
      const result = validatePmdConvergentCandidate(c);
      expect(result.valid, code).toBe(false);
      expect(
        result.diagnostics.map((d) => d.code),
        code,
      ).toContain(code);
    }
  });
  it('supports a self-contained custom catalog, without mutating caller data', () => {
    const catalog = {
      catalog_id: 'example',
      catalog_version: '1',
      roles: [{ id: 'r' }],
      styles: [{ id: 's', properties: { topic: { custom: { size: 7 } } } }],
      rules: [
        {
          id: 'rule',
          kind: 'semantic',
          match: { semantic_role: 'r' },
          priority: 1,
          style_ref: 's',
        },
      ],
    };
    const input =
      '---\npmd_version: "1.0.0"\ncatalog: {id: example, version: "1"}\n---\n:::pmd\nrole: r\n:::\n# Root\n';
    const before = JSON.stringify(catalog);
    const c = parsePmdConvergent(input, '<memory>', { catalog }).candidate;
    expect(c.styleRecords[0]?.values).toEqual({ topic: { custom: { size: 7 } } });
    expect(JSON.stringify(catalog)).toBe(before);
    expect(validatePmdConvergentCandidate(JSON.parse(JSON.stringify(c))).valid).toBe(true);
    catalog.styles[0]!.properties.topic.custom.size = 8;
    expect(c.styleDefinitions.catalog?.data).not.toEqual(catalog);
  });
  it('retains distinct absence/reset and rejects invalid PMD and invalid JSON input', () => {
    const c = parsePmdConvergent(
      '---\npmd_version: "1.0.0"\n---\n:::pmd\nstyle_overrides: {topic: {future: null}}\n:::\n# Root\n',
    ).candidate;
    expect(c.styleRecords[0]?.values).toEqual({});
    expect(c.styleRecords[0]?.layers[0]?.operations).toEqual([
      { path: ['topic', 'future'], action: 'reset' },
    ]);
    expect(validatePmdConvergentCandidate(c).valid).toBe(true);
    expect(() => parsePmdConvergent('# Root')).toThrow();
    expect(() => parsePmdConvergent(source, '<memory>', { catalog: new Map() })).toThrow(
      PmdConvergenceError,
    );
    expect(validatePmdConvergentCandidate({}).valid).toBe(false);
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    expect(validatePmdConvergentCandidate(cycle).valid).toBe(false);
    expect(validatePmdConvergentCandidate({ [Symbol('extra')]: 1 }).valid).toBe(false);
    let accessed = false;
    const accessor = Object.defineProperty({}, 'hidden', {
      enumerable: true,
      get() {
        accessed = true;
        return 1;
      },
    });
    expect(validatePmdConvergentCandidate(accessor).valid).toBe(false);
    expect(accessed).toBe(false);
  });
  it('does not replace legacy Markdown, IR v1, or its inbound adapter', () => {
    const legacy = parseMarkdown('# Root\n\n## Child\n');
    expect(legacy.irVersion).toBe('1.0.0');
    expect(importConvergentIr(legacy).candidate.origin).toBe('typescript-ir-1.0');
    expect(() => importConvergentIr(build())).toThrow();
  });
  it('retains the valid PMD ordered-list start zero in the convergent draft', () => {
    const c = parsePmdConvergent(
      '---\npmd_version: "1.0.0"\n---\n# Root\n\n0. Zero\n1. One\n',
    ).candidate;
    expect(c.sheets[0].root.content[0]).toMatchObject({ type: 'list', ordered: true, start: 0 });
    expect(validatePmdConvergentCandidate(c).valid).toBe(true);
  });
});
