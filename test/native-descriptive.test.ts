import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  applyNativeDescriptiveTreeTable,
  DESCRIPTIVE_MARKER_SHA256,
  descriptiveMarkerPng,
  projectNativeDescriptiveTreeTable,
  readNativeXMind,
} from '../src/core-api.js';

const source = zipSync({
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
                title: 'Una descripción extensa',
                markers: [{ markerId: 'star-red' }],
                style: { id: 'style-a', properties: { 'svg:fill': '#ff0000' } },
                children: { attached: [{ id: 'b', title: 'Texto literal.' }] },
              },
              {
                id: 'c',
                title: 'Otro texto.',
                style: { id: 'style-c', properties: { 'svg:fill': '#FFFFFF33' } },
              },
            ],
          },
        },
      },
    ]),
  ),
  'manifest.json': strToU8(JSON.stringify({ 'file-entries': { 'content.json': {} } })),
  'resources/example.bin': Uint8Array.of(1, 2, 3),
});

describe('TreeTable descriptivo reversible', () => {
  it('aplica el marcador y perfil, conserva hijos, identidad y celdas no marcadas', () => {
    const projection = projectNativeDescriptiveTreeTable(source, 's', 'r');
    const edited = projection.markdown.replace(
      'Una descripción extensa [numbering=none]',
      'Una descripción extensa [numbering=none; descriptive=true]',
    );
    const result = applyNativeDescriptiveTreeTable(source, projection, edited);
    const doc = readNativeXMind(result);
    const nodes = doc.sheets[0]!.topics;
    expect(nodes.map((n) => n.id)).toEqual(['r', 'a', 'b', 'c']);
    expect(nodes[1]!.title).toBe('Una\ndescripción\nextensa');
    expect(nodes[1]!.raw.style).toMatchObject({
      properties: { 'svg:fill': '#FFFFFF33', 'fo:font-weight': '700' },
    });
    expect(nodes[1]!.raw.markers).toContainEqual({ markerId: 'star-red' });
    expect(nodes[2]!.raw).toEqual(readNativeXMind(source).sheets[0]!.topics[2]!.raw);
    expect(nodes[3]!.raw).toEqual(readNativeXMind(source).sheets[0]!.topics[3]!.raw);
    expect(doc.entries.some((e) => e.sha256 === DESCRIPTIVE_MARKER_SHA256)).toBe(true);
    const again = projectNativeDescriptiveTreeTable(result, 's', 'r');
    expect(again.markdown).toBe(edited);
    const twice = applyNativeDescriptiveTreeTable(result, again, again.markdown);
    expect(readNativeXMind(twice).content).toEqual(doc.content);
    const removed = applyNativeDescriptiveTreeTable(
      result,
      again,
      again.markdown.replace('; descriptive=true', ''),
    );
    expect(projectNativeDescriptiveTreeTable(removed, 's', 'r').markdown).toBe(projection.markdown);
    expect(readNativeXMind(removed).sheets[0]!.topics[1]!.raw.markers).toEqual([
      { markerId: 'star-red' },
    ]);
  });
  it('rechaza edición fuera de alcance, origen distinto e icono incorrecto', () => {
    const p = projectNativeDescriptiveTreeTable(source, 's', 'r');
    expect(() =>
      applyNativeDescriptiveTreeTable(source, p, p.markdown.replace('Texto literal.', 'Otro')),
    ).toThrow('DESCRIPTIVE_SCOPE');
    expect(() =>
      applyNativeDescriptiveTreeTable(source, { ...p, archiveSha256: 'bad' }, p.markdown),
    ).toThrow('DESCRIPTIVE_SOURCE');
    expect(() => applyNativeDescriptiveTreeTable(source, p, p.markdown, Uint8Array.of(0))).toThrow(
      'DESCRIPTIVE_RESOURCE',
    );
    expect(descriptiveMarkerPng().length).toBeGreaterThan(0);
  });
});
