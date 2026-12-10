import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL, URL } from 'node:url';
import { TextEncoder, TextDecoder } from 'node:util';
import { Blob } from 'node:buffer';
import { createContext, runInContext } from 'node:vm';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { setTimeout, clearTimeout } from 'node:timers';
import * as core from 'xmind-md-ts';
import { zipSync } from 'fflate';

const pmd = readFileSync('research/pmd-comparison/preview.pmd.md', 'utf8');
const pmdAsset = '---\npmd_version: "1.0.0"\n---\n# Árbol\n\n![Imagen](images/árbol.png)\n';
const md = '# Raíz\n\n## Hijo\n\nTexto **fuerte**.\n';
const installIndex = process.argv.indexOf('--installed-dir');
const resolveDirectory = installIndex < 0 ? resolve('.') : resolve(process.argv[installIndex + 1]);
const legacy = core.parseMarkdown(md, { sourcePath: 'maps/demo.md' });
const nativeBytes = [...readFileSync('artifacts/aud-009/aud-009-desktop-validation.xmind')];
const native = core.readNativeXMind(Uint8Array.from(nativeBytes));
const envelope = core.readNativeEnvelope(Uint8Array.from(nativeBytes));
const matrixBytes = [
  ...zipSync({
    'content.json': readFileSync('fixtures/native-matrix.json'),
    'resources/demo.bin': Uint8Array.of(0, 255),
  }),
];
const matrixModel = core.readNativeEnvelope(Uint8Array.from(matrixBytes));
const matrices = core.projectNativeMatrices(matrixModel);
const summarizeIdentities = (index) => ({
  identities: index.identities,
  references: index.references,
  groups: index.groups,
  resources: index.resources,
  issues: index.issues,
});
const summarizeEnvelope = (doc) => ({
  coverage: doc.coverage,
  resources: doc.resources,
  sheets: doc.sheets.map((s) => ({
    key: s.key,
    fields: s.fields.map((f) => [f.key, f.kind]),
    references: s.references,
    topics: s.topics.map((t) => [t.key, t.path, t.fields.map((f) => [f.key, f.kind])]),
  })),
  frozen: Object.isFrozen(doc.content),
});
const summarizeNative = (doc) => ({
  archiveSha256: doc.archiveSha256,
  entries: doc.entries.map(({ name, sha256, bytes }) => ({ name, sha256, bytes })),
  content: doc.content,
  topics: doc.sheets.map((s) => s.topics.map((t) => [t.id, t.parentIndex, t.collection])),
});
const expected = {
  legacy,
  pmd: core.parsePmdConvergent(pmd, 'preview.pmd.md'),
  asset: core.parsePmdConvergent(pmdAsset, 'asset.pmd.md'),
  imported: core.importConvergentIr(legacy),
  svg: core.renderSvg(legacy).svg,
  native: summarizeNative(native),
  envelope: summarizeEnvelope(envelope),
  identities: summarizeIdentities(core.indexNativeIdentities(envelope)),
  identityComparison: core.compareNativeTopicIdentities(envelope, envelope),
  matrices,
  matrixTransport: core.parseNativeMatrixTransport(
    JSON.stringify(core.createNativeMatrixTransport(matrixModel, matrices[0])),
  ),
};
const bundle = await build({
  stdin: {
    contents: `import * as api from 'xmind-md-ts/browser';
      import * as root from 'xmind-md-ts';
      globalThis.smoke = (async () => {
        if ('exportXMindFile' in api || 'exportSvgFile' in root) throw Error('Node adapter exposed');
        const legacy = root.parseMarkdown(${JSON.stringify(md)}, {sourcePath:'maps/demo.md'});
        const pmd = api.parsePmdConvergent(${JSON.stringify(pmd)}, 'preview.pmd.md');
        const asset = api.parsePmdConvergent(${JSON.stringify(pmdAsset)}, 'asset.pmd.md');
        const imported = root.importConvergentIr(legacy);
        if (!root.validateIrDocumentComplete(legacy).valid || !api.validatePmdConvergentCandidate(JSON.parse(JSON.stringify(pmd.candidate))).valid) throw Error('Validation failed');
        if (await api.createJsonBlob(legacy).text() !== root.serializeIrJson(legacy)) throw Error('JSON Blob mismatch');
        const svg = await api.createSvgBlob(legacy).blob.text();
        const native = await api.readNativeXMindBlob(new Blob([Uint8Array.from(${JSON.stringify(nativeBytes)})]));
        const envelope = root.readNativeEnvelope(native.originalBytes());
        const matrixModel = root.readNativeEnvelope(Uint8Array.from(${JSON.stringify(matrixBytes)}));
        const matrices = root.projectNativeMatrices(matrixModel);
        return {legacy,pmd,asset,imported,svg,native:(${summarizeNative.toString()})(native),envelope:(${summarizeEnvelope.toString()})(envelope),identities:(${summarizeIdentities.toString()})(root.indexNativeIdentities(envelope)),identityComparison:root.compareNativeTopicIdentities(envelope,envelope),matrices,matrixTransport:root.parseNativeMatrixTransport(JSON.stringify(root.createNativeMatrixTransport(matrixModel,matrices[0])))};
      })();`,
    resolveDir: resolveDirectory,
  },
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2022',
  write: false,
  metafile: true,
});
const forbidden = Object.keys(bundle.metafile.inputs).filter((input) =>
  /(?:^|\/)src\/(?:cli\/|node-api\.|adapters\/(?:node\/|xmind\/xmind-adapter\.|svg\/svg-adapter\.))|node_modules\/xmind\//.test(
    input,
  ),
);
assert.deepEqual(forbidden, []);
const code = bundle.outputFiles[0].text;
// The remark dependency uses the DOM for named character references in browsers.
// This minimal local fixture shim is not a browser; Chrome tests the actual DOM.
const document = {
  createElement: () => ({
    textContent: '',
    set innerHTML(value) {
      this.textContent = value === '&amp;' ? '&' : value;
    },
  }),
};
const context = createContext({
  URL,
  TextEncoder,
  TextDecoder,
  Blob,
  setTimeout,
  clearTimeout,
  document,
});
runInContext(code, context, { timeout: 10000 });
const actual = await runInContext('smoke', context);
assert.deepEqual(JSON.parse(JSON.stringify(actual)), JSON.parse(JSON.stringify(expected)));
process.stdout.write(
  `API portable: ${code.length} caracteres de bundle; sin módulos de Node, paridad completa en VM.\n`,
);

if (process.argv.includes('--chrome')) {
  const dir = mkdtempSync(join(tmpdir(), 'xmind-core-browser-'));
  try {
    writeFileSync(join(dir, 'bundle.js'), code);
    writeFileSync(
      join(dir, 'check.js'),
      `smoke.then(value => { document.body.dataset.result = JSON.stringify(value) === ${JSON.stringify(JSON.stringify(expected))} ? 'pass' : 'mismatch'; }).catch(error => { document.body.dataset.result = 'fail'; document.body.textContent = String(error); });`,
    );
    writeFileSync(
      join(dir, 'index.html'),
      '<!doctype html><meta charset="utf-8"><body data-result="pending"><script src="bundle.js"></script><script src="check.js"></script></body>',
    );
    const result = spawnSync(
      'google-chrome',
      [
        '--headless',
        '--disable-gpu',
        '--virtual-time-budget=10000',
        '--dump-dom',
        pathToFileURL(join(dir, 'index.html')).href,
      ],
      { encoding: 'utf8', timeout: 30000 },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /data-result="pass"/);
    process.stdout.write('Chrome real: paridad de IR, PMD, identidad, validación, SVG y Blob.\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
