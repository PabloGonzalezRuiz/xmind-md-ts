import { describe, expect, it } from 'vitest';
import { parsePmdDraft } from '../src/pmd/index.js';

const front = '---\npmd_version: "1.0.0"\ncatalog: {id: xmind-md.study, version: "1.0.0"}\n---\n';
const doc = (props: string) => `${front}:::pmd\nid: root\n${props}\n:::\n# Root\n`;

describe('PMD catalog declaration projection', () => {
  it('validates pinned catalog identity, role, explicit style and property overrides', () => {
    const result = parsePmdDraft(
      doc(
        'role: legal.document_title\nstyle_ref: visual.legal.hierarchy\nstyle_overrides: {topic: {text: {font_size: 16, color: null}, fill: {opacity: 0.5}}}',
      ),
    );
    expect(result.styles).toEqual({
      catalog: { id: 'xmind-md.study', version: '1.0.0' },
      inheritance: 'catalog',
      topics: [
        {
          topicId: 'root',
          semanticRole: 'legal.document_title',
          styleRef: 'visual.legal.hierarchy',
          roleStyleRef: 'visual.legal.document-title',
          overrides: { topic: { text: { font_size: 16, color: null }, fill: { opacity: 0.5 } } },
        },
      ],
    });
  });
  it.each([
    'role: missing',
    'style_ref: missing',
    'style_overrides: {topic: {unknown: 1}}',
    'style_overrides: {topic: {text: {font_size: true}}}',
    'style_overrides: {topic: {text: 1}}',
  ])('rejects invalid declaration: %s', (props) => {
    expect(() => parsePmdDraft(doc(props))).toThrowError(
      expect.objectContaining({ code: 'PMD_CATALOG' }),
    );
  });
  it('rejects mismatched catalog versions and missing role styles', () => {
    expect(() => parsePmdDraft(doc('').replace('"1.0.0"}', '"2.0.0"}'))).toThrowError(
      expect.objectContaining({ code: 'PMD_CATALOG' }),
    );
    const catalog = {
      catalog_id: 'xmind-md.study',
      catalog_version: '1.0.0',
      roles: [{ id: 'role', style_ref: 'missing' }],
      styles: [],
    };
    expect(() => parsePmdDraft(doc(''), '<memory>', { catalog })).toThrowError(
      expect.objectContaining({ code: 'PMD_CATALOG' }),
    );
  });
  it('allows unbound overrides when no catalog is declared and retains no-inheritance mode', () => {
    const source =
      '---\npmd_version: "1.0.0"\ninheritance: {mode: none}\n---\n:::pmd\nid: root\nstyle_overrides: {topic: {future: null}}\n:::\n# Root\n';
    expect(parsePmdDraft(source).styles).toEqual({
      inheritance: 'none',
      topics: [{ topicId: 'root', overrides: { topic: { future: null } } }],
    });
  });
});
