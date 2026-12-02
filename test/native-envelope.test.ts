import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { zipSync, strToU8 } from 'fflate';
import { readNativeEnvelope, readNativeXMind } from '../src/core-api.js';
import type { NativeEntity } from '../src/core-api.js';

const encode = (value: unknown) => strToU8(JSON.stringify(value));
const sheet = {
  id: 's1',
  title: 'Hoja',
  revisionId: 'revision-original',
  theme: {
    colorThemeId: 'native-color',
    skeletonThemeId: 'native-skeleton',
    topic: { properties: { 'fo:color': '#aabbcc', future: 'literal' } },
  },
  rootTopic: {
    id: 'root',
    title: 'Raíz',
    structureClass: 'org.xmind.ui.spreadsheet',
    style: { id: 'style-1', properties: { 'fo:font-size': '18', 'line-color': 'none' } },
    notes: { plain: { content: 'Nota' }, html: { content: { paragraphs: [] } } },
    markers: [{ markerId: 'custom-marker' }],
    extensions: [
      {
        provider: 'org.xmind.ui.spreadsheet',
        content: [
          {
            name: 'columns',
            content: [
              { name: 'leading-column', content: 'ID' },
              { name: 'column', content: 'Clase' },
            ],
          },
        ],
      },
    ],
    children: {
      attached: [
        null,
        {
          id: 'a',
          title: 'Fila',
          children: {
            attached: [
              {
                id: 'b',
                title: 'Celda',
                labels: ['Clase'],
                image: { src: 'xap:resources/demo.bin', width: 10.25 },
                futureProperty: { enabled: false, value: null },
              },
            ],
          },
        },
      ],
      summary: [{ id: 'summary', title: 'Resumen' }],
      detached: [{ id: 'f', title: 'Flotante', href: 'https://example.invalid/' }],
    },
    summaries: [{ id: 'sum', range: '(0,1)', topicId: 'summary' }],
    boundaries: [{ id: 'boundary', range: '(0,1)' }],
    futureTop: ['opaque', 0],
  },
  relationships: [
    null,
    { id: 'r', end1Id: 'a', end2Id: 'b', controlPoints: { '0': { x: 1, y: 2 } } },
  ],
  customMarkerGroups: [
    {
      id: 'group',
      singleton: true,
      markers: [{ id: 'custom-marker', resource: 'resources/demo.bin' }],
    },
  ],
  unknownSheet: { enabled: true },
};
const entries = {
  'content.json': encode([sheet]),
  'metadata.json': encode({ creator: 'synthetic', future: 0 }),
  'manifest.json': encode({ 'file-entries': { 'resources/demo.bin': {} } }),
  'resources/demo.bin': Uint8Array.of(0, 1, 255),
  'opaque/future.bin': Uint8Array.of(42),
};

function verifyCoverage(entity: NativeEntity) {
  expect(Object.fromEntries(entity.fields.map((field) => [field.key, field.value]))).toEqual(
    entity.raw,
  );
  expect(entity.fields.map((field) => field.key)).toEqual(Object.keys(entity.raw));
}

describe('06.2 native envelope', () => {
  it('classifies every top-level property without changing values or removing unknowns', () => {
    const model = readNativeEnvelope(zipSync(entries));
    expect(model.content).toEqual([sheet]);
    const s = model.sheets[0]!;
    verifyCoverage(s);
    for (const topic of s.topics) verifyCoverage(topic);
    expect(s.fields.find((f) => f.key === 'theme')?.kind).toBe('theme');
    expect(s.fields.find((f) => f.key === 'unknownSheet')?.kind).toBe('opaque');
    expect(s.topics[0]?.fields.find((f) => f.key === 'style')?.value).toEqual(
      sheet.rootTopic.style,
    );
    expect(s.topics[0]?.fields.find((f) => f.key === 'extensions')?.value).toEqual(
      sheet.rootTopic.extensions,
    );
    expect(model.coverage.total).toBe(
      s.fields.length + s.topics.reduce((n, t) => n + t.fields.length, 0),
    );
    expect(model.coverage.opaque).toBe(3);
  });
  it('preserves exact source paths, even when non-topic values precede topics', () => {
    const model = readNativeEnvelope(zipSync(entries));
    const [root, row, cell, summary, floating] = model.sheets[0]!.topics;
    expect(row?.path).toEqual([0, 'rootTopic', 'children', 'attached', 1]);
    expect(cell?.path).toEqual([
      0,
      'rootTopic',
      'children',
      'attached',
      1,
      'children',
      'attached',
      0,
    ]);
    expect(cell?.parentKey).toBe(row?.key);
    expect(summary?.parentKey).toBe(root?.key);
    expect(floating?.collection).toBe('detached');
    expect(model.sheets[0]?.references.map((r) => [r.field, r.value, r.status])).toEqual([
      ['relationships[1].end1Id', 'a', 'resolved'],
      ['relationships[1].end2Id', 'b', 'resolved'],
      ['summaries[0].topicId', 'summary', 'resolved'],
    ]);
  });
  it('keeps resources, original bytes and unknown entries independently recoverable', () => {
    const bytes = zipSync(entries);
    const model = readNativeEnvelope(bytes);
    expect(model.resources.map((r) => [r.uri, r.status])).toEqual([
      ['xap:resources/demo.bin', 'embedded'],
      ['https://example.invalid/', 'external-or-opaque'],
      ['resources/demo.bin', 'embedded'],
    ]);
    expect(model.metadata).toEqual({ creator: 'synthetic', future: 0 });
    expect(model.entries.map((e) => e.name)).toEqual(Object.keys(entries));
    for (const entry of model.entries)
      expect(entry.readBytes()).toEqual(entries[entry.name as keyof typeof entries]);
    expect(model.originalBytes()).toEqual(bytes);
    model.originalBytes().fill(0);
    expect(model.originalBytes()).toEqual(bytes);
  });
  it('keeps the snapshot deeply immutable and does not change mutable reader semantics', () => {
    const bytes = zipSync(entries);
    const model = readNativeEnvelope(bytes);
    expect(Object.isFrozen(model)).toBe(true);
    expect(Object.isFrozen(model.sheets[0]!.topics[0]!.raw.style)).toBe(true);
    expect(Object.isFrozen(model.sheets[0]!.topics[0]!.path)).toBe(true);
    expect(Object.isFrozen(model.entries[0])).toBe(true);
    expect(Object.isFrozen(model.content)).toBe(true);
    expect(Object.isFrozen(readNativeXMind(bytes).content)).toBe(false);
  });
  it('diagnoses ambiguous identities and missing references without repairing source data', () => {
    const duplicate = {
      ...sheet,
      rootTopic: {
        id: 'root',
        children: {
          attached: [{ id: 'a', image: { src: 'xap:resources/absent.bin' } }, { id: 'a' }],
        },
      },
      relationships: [{ end1Id: 'a', end2Id: 'b' }],
    };
    const model = readNativeEnvelope(zipSync({ 'content.json': encode([duplicate]) }));
    expect(model.sheets[0]?.references.map((r) => r.status)).toEqual(['ambiguous', 'missing']);
    expect(model.resources[0]?.status).toBe('missing');
    expect(model.sheets[0]?.topics.map((t) => t.id)).toEqual(['root', 'a', 'a']);
    expect(model.content).toEqual([duplicate]);
  });
  it('retains the public AUD-009 map, all field coverage and all archive entries', async () => {
    const bytes = await readFile('artifacts/aud-009/aud-009-desktop-validation.xmind');
    const model = readNativeEnvelope(bytes);
    const reader = readNativeXMind(bytes);
    expect(model.content).toEqual(reader.content);
    expect(model.entries.map((e) => e.sha256)).toEqual(reader.entries.map((e) => e.sha256));
    for (const s of model.sheets) {
      verifyCoverage(s);
      for (const topic of s.topics) verifyCoverage(topic);
    }
  });
});
