import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { zipSync, strToU8 } from 'fflate';
import {
  compareNativeTopicIdentities,
  indexNativeIdentities,
  readNativeEnvelope,
} from '../src/core-api.js';

const root = {
  id: 'root',
  title: 'Raíz',
  style: { id: 'shared', properties: { 'fo:color': '#fff' } },
  children: {
    attached: [
      {
        id: 'a',
        title: 'Igual',
        markers: [{ markerId: 'a' }, { markerId: 'priority-one' }],
        image: { src: 'xap:resources/demo.bin' },
        future: { id: 'a' },
      },
      { id: 'b', title: 'Igual', style: { id: 'shared', properties: {} } },
      { id: 'c', title: 'Otro' },
    ],
    summary: [{ id: 'sum-topic', title: 'Resumen' }],
  },
  summaries: [{ id: 'sum', range: '(0,1)', topicId: 'sum-topic' }],
  boundaries: [{ id: 'bound', range: '(1,2)' }],
};
const sheet = {
  id: 'sheet-a',
  title: 'Hoja',
  revisionId: 'revision',
  rootTopic: root,
  relationships: [{ id: 'a', end1Id: 'a', end2Id: 'b' }],
  customMarkerGroups: [{ id: 'group', markers: [{ id: 'a', resource: 'resources/demo.bin' }] }],
  theme: { topic: { id: 'shared', properties: {} } },
};
const second = { id: 'sheet-b', rootTopic: { id: 'a', title: 'Igual' } };
const make = (content: unknown) =>
  readNativeEnvelope(
    zipSync({
      'content.json': strToU8(JSON.stringify(content)),
      'resources/demo.bin': Uint8Array.of(0, 1, 255),
    }),
  );

describe('06.3 typed native identities', () => {
  it('scopes identity by sheet and type, never by title, revision or opaque fields', () => {
    const model = make([sheet, second]);
    const index = indexNativeIdentities(model);
    expect(index.find('topic', 'sheet:0', 'a')).toHaveLength(1);
    expect(index.find('topic', 'sheet:1', 'a')).toHaveLength(1);
    expect(index.find('marker', 'sheet:0', 'a')).toHaveLength(1);
    expect(index.find('relationship', 'sheet:0', 'a')).toHaveLength(1);
    expect(index.identities.filter((i) => i.id === 'revision')).toHaveLength(0);
    expect(index.identities.filter((i) => i.id === 'shared')).toHaveLength(3);
    expect(index.issues.filter((i) => i.code === 'XMIND_ID_DUPLICATE')).toHaveLength(0);
    expect(Object.isFrozen(index.identities[0]?.path)).toBe(true);
    expect(index.find('topic', 'sheet:0', 'a')[0]?.path).toEqual([
      0,
      'rootTopic',
      'children',
      'attached',
      0,
    ]);
  });
  it('resolves relationship endpoints, markers and exact embedded resources without guessing built-ins', () => {
    const i = indexNativeIdentities(make([sheet]));
    expect(i.references.filter((r) => r.kind === 'topic').map((r) => [r.value, r.status])).toEqual([
      ['a', 'resolved'],
      ['b', 'resolved'],
      ['sum-topic', 'resolved'],
    ]);
    expect(i.references.filter((r) => r.kind === 'marker').map((r) => [r.value, r.status])).toEqual(
      [
        ['a', 'resolved'],
        ['priority-one', 'unclassified'],
      ],
    );
    expect(i.references.filter((r) => r.kind === 'resource').map((r) => r.targets)).toEqual([
      ['resources/demo.bin'],
      ['resources/demo.bin'],
    ]);
    expect(i.resources.find((r) => r.name === 'resources/demo.bin')?.bytes).toBe(3);
  });
  it('projects exact inclusive ranges to members and checks summary ownership', () => {
    const m = make([sheet]);
    const i = indexNativeIdentities(m);
    const ids = new Map(m.sheets[0]!.topics.map((t) => [t.key, t.id]));
    expect(i.groups.map((g) => [g.kind, g.status, g.memberKeys.map((k) => ids.get(k))])).toEqual([
      ['summary', 'resolved', ['a', 'b']],
      ['boundary', 'resolved', ['b', 'c']],
    ]);
    expect(i.issues).toEqual([]);
  });
  it('diagnoses duplicate IDs, ambiguous references, invalid ranges, and absent resources', () => {
    const bad = {
      ...sheet,
      rootTopic: {
        ...root,
        children: {
          attached: [{ id: 'a', image: { src: 'xap:resources/missing.bin' } }, { id: 'a' }],
        },
        summaries: [{ id: 'sum', range: '(0,4)', topicId: 'a' }],
        boundaries: [{ id: 'bound', range: 'unknown' }],
      },
      relationships: [{ id: 'r', end1Id: 'a', end2Id: 'absent' }],
    };
    const m = make([bad]);
    const i = indexNativeIdentities(m);
    expect(i.references.filter((r) => r.kind === 'topic').map((r) => r.status)).toEqual([
      'ambiguous',
      'missing',
      'ambiguous',
    ]);
    expect(i.groups.map((g) => g.status)).toEqual(['invalid', 'unclassified']);
    expect(i.issues.some((x) => x.code === 'XMIND_ID_DUPLICATE')).toBe(true);
    expect(i.issues.some((x) => x.code === 'XMIND_RESOURCE_MISSING')).toBe(true);
    expect(m.content).toEqual([bad]);
  });
  it('matches reordered and renamed topics by native IDs, not ordinal keys', () => {
    const before = make([sheet, second]);
    const after = make([
      second,
      {
        ...sheet,
        rootTopic: {
          ...root,
          children: {
            ...root.children,
            attached: [
              root.children.attached[1],
              { ...root.children.attached[0], title: 'Renombrado' },
              { id: 'new', title: 'Nuevo' },
            ],
          },
        },
      },
    ]);
    const changes = compareNativeTopicIdentities(before, after);
    expect(changes.find((c) => c.sheetId === 'sheet-a' && c.topicId === 'a')).toMatchObject({
      status: 'matched',
      pathChanged: true,
      titleChanged: true,
    });
    expect(changes.find((c) => c.sheetId === 'sheet-a' && c.topicId === 'c')?.status).toBe(
      'absent',
    );
    expect(changes.find((c) => c.sheetId === 'sheet-a' && c.topicId === 'new')?.status).toBe('new');
    expect(changes.find((c) => c.sheetId === 'sheet-b' && c.topicId === 'a')?.status).toBe(
      'matched',
    );
    expect(
      compareNativeTopicIdentities(before, make([sheet, sheet])).find((c) => c.topicId === 'root')
        ?.status,
    ).toBe('ambiguous');
  });
  it('indexes the public acceptance map without changing original bytes', async () => {
    const bytes = await readFile('artifacts/aud-009/aud-009-desktop-validation.xmind');
    const model = readNativeEnvelope(bytes);
    const index = indexNativeIdentities(model);
    expect(index.identities.filter((r) => r.kind === 'topic')).toHaveLength(
      model.sheets.reduce((n, s) => n + s.topics.length, 0),
    );
    expect(index.archiveSha256).toBe(model.archiveSha256);
    expect(model.originalBytes()).toEqual(Uint8Array.from(bytes));
  });
});
