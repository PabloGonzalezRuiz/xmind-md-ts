import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as core from '../src/core-api.js';
import * as host from '../src/node-api.js';
import * as browser from '../src/browser-api.js';
import { assetIdentity, sha256Hex } from '../src/core/hash.js';
import { equalData } from '../src/core/equality.js';

describe('TS-CORE-05 API separation', () => {
  it('keeps the existing hash identities byte for byte', () => {
    for (const text of ['', 'Árbol 🦊', 'PMD\0identidad', 'https://example.invalid/imagen.png']) {
      expect(sha256Hex(text)).toBe(createHash('sha256').update(text).digest('hex'));
      const bytes = createHash('sha1')
        .update(Buffer.from('6ba7b8119dad11d180b400c04fd430c8', 'hex'))
        .update(text)
        .digest();
      bytes[6] = (bytes[6]! & 15) | 80;
      expect(assetIdentity(text)).toBe(`asset_${bytes.toString('hex').slice(0, 16)}`);
    }
  });
  it('preserves strict JSON and Map equivalence', () => {
    expect(equalData({ a: [1, null], b: 'x' }, { b: 'x', a: [1, null] })).toBe(true);
    expect(equalData({ a: -0 }, { a: 0 })).toBe(false);
    expect(
      equalData(
        new Map([
          ['a', 1],
          ['b', 2],
        ]),
        new Map([
          ['b', 2],
          ['a', 1],
        ]),
      ),
    ).toBe(true);
    expect(equalData(new Map([['a', 1]]), new Map([['a', 2]]))).toBe(false);
  });
  it('provides safe distinct entry points and portable validation', () => {
    expect(core.coreApiVersion).toBe(host.applicationVersion);
    expect(core).not.toHaveProperty('exportXMindFile');
    expect(browser).not.toHaveProperty('exportSvgFile');
    expect(host.exportXMindFile).toBeTypeOf('function');
    const ir = core.parseMarkdown('# Raíz\n\n![Imagen](images/demo.png)', {
      sourcePath: '/workspace/maps/demo.md',
    });
    expect(core.validateIrDocumentComplete(ir, { assetRootDirectory: '/workspace' }).valid).toBe(
      true,
    );
    expect(core.validateIrDocumentComplete(ir, { assetRootDirectory: '/unrelated' }).valid).toBe(
      false,
    );
  });
  it('renders the same bytes via pure SVG, Node file and browser Blob', async () => {
    const ir = core.parseMarkdown('# Raíz\n\n## Hijo\n\nTexto');
    const before = JSON.stringify(ir);
    const rendered = core.renderSvg(ir);
    const dir = await mkdtemp(join(tmpdir(), 'xmind-core-test-'));
    try {
      const output = await host.exportSvgFile(ir, { outputPath: join(dir, 'demo.svg') });
      expect(await readFile(output.outputPath, 'utf8')).toBe(rendered.svg);
      expect(await browser.createSvgBlob(ir).blob.text()).toBe(rendered.svg);
      expect(await browser.createJsonBlob(ir).text()).toBe(core.serializeIrJson(ir));
      expect(JSON.stringify(ir)).toBe(before);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
