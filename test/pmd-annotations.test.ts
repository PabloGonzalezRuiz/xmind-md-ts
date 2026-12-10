import { describe, expect, it } from 'vitest';
import { parsePmdDraft } from '../src/pmd/index.js';

const front = '---\npmd_version: "1.0.0"\n---\n';
const doc = (properties: string) =>
  `${front}:::pmd\nid: root\n${properties}\n:::\n# Root\n:::pmd\nid: child\n:::\n## Child\n`;

describe('PMD annotation projection', () => {
  it('projects labels, explicit and generated markers, task dates and topic/web/file links', () => {
    const source = doc(
      'labels: [Estudiar, Repasar]\nmarkers: [{id: m1, group: priority, value: 1}, {group: done, value: false}]\ntask: {status: doing, progress: 25, start_date: "2026-12-02", due_date: "2026-12-15", assignee: null}\nlinks: [{id: l1, kind: topic, target: child}, {kind: web, target: "https://example.com", title: Example}, {kind: file, target: "documents/a.pdf"}]',
    );
    const result = parsePmdDraft(source);
    expect(result.annotations[0]).toMatchObject({
      topicId: 'root',
      labels: [{ text: 'Estudiar' }, { text: 'Repasar' }],
      markers: [
        { id: 'm1', group: 'priority', value: 1 },
        { group: 'done', value: false },
      ],
      task: {
        status: 'doing',
        progress: 25,
        startDate: '2026-12-02',
        dueDate: '2026-12-15',
        assignee: null,
      },
      links: [
        { id: 'l1', kind: 'topic', target: 'child' },
        { kind: 'web', target: 'https://example.com', title: 'Example' },
        { kind: 'file', target: 'documents/a.pdf' },
      ],
    });
    expect(parsePmdDraft(source).annotations).toEqual(result.annotations);
    const generated = result.annotations[0]!.labels.map((label) => label.id);
    expect(new Set(generated).size).toBe(2);
  });
  it('keeps note blocks independently addressable with stable IDs', () => {
    const source = front + '# Root\n:::pmd-note\nFirst **bold**.\n:::\n:::pmd-note\nSecond.\n:::\n';
    const result = parsePmdDraft(source);
    expect(result.annotations[0]!.notes).toMatchObject([
      {
        blocks: [
          {
            type: 'paragraph',
            runs: [{ text: 'First ' }, { text: 'bold', marks: ['strong'] }, { text: '.' }],
          },
        ],
      },
      { blocks: [{ type: 'paragraph', runs: [{ text: 'Second.' }] }] },
    ]);
    expect(result.annotations[0]!.notes[0]!.id).not.toBe(result.annotations[0]!.notes[1]!.id);
    expect(parsePmdDraft(source).annotations).toEqual(result.annotations);
  });
  it.each([
    'labels: not-a-list',
    'labels: [3]',
    'markers: [{group: priority, value: null}]',
    'markers: [{group: "", value: 1}]',
    'markers: [{group: priority, value: 1, extra: true}]',
    'task: {progress: -1}',
    'task: {progress: 101}',
    'task: {progress: true}',
    'task: {progress: 0.5}',
    'task: {due_date: "2026-02-29"}',
    'task: {status: 10}',
    'links: [{kind: invalid, target: child}]',
    'links: [{kind: topic, target: ""}]',
  ])('rejects invalid annotation: %s', (properties) => {
    expect(() => parsePmdDraft(doc(properties))).toThrowError(
      expect.objectContaining({ code: 'PMD_ANNOTATION' }),
    );
  });
  it('rejects unresolved topic links and global identifier collisions', () => {
    expect(() => parsePmdDraft(doc('links: [{kind: topic, target: missing}]'))).toThrowError(
      expect.objectContaining({ code: 'PMD_CONTENT_REFERENCE' }),
    );
    for (const properties of [
      'markers: [{id: child, group: priority, value: 1}]',
      'markers: [{id: x, group: priority, value: 1}]\nlinks: [{id: x, kind: topic, target: child}]',
    ]) {
      expect(() => parsePmdDraft(doc(properties))).toThrowError(
        expect.objectContaining({ code: 'PMD_DUPLICATE_ID' }),
      );
    }
  });
});
