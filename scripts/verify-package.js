import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';

const packageRoot = resolve('.');
const outputDirectory = mkdtempSync(join(tmpdir(), 'xmind-md-ts-package-'));
const installDirectory = join(outputDirectory, 'install');
const npmCli = process.env.npm_execpath;

if (!npmCli) {
  throw new Error('Run this script through npm.');
}

function run(command, args, description, options = {}) {
  const result = spawnSync(command, args, {
    cwd: packageRoot,
    encoding: 'utf8',
    ...options,
  });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout);
    throw new Error(`Failed ${description} (${result.status}).`);
  }
  return result.stdout;
}

try {
  const packed = run(
    process.execPath,
    [npmCli, 'pack', '--json', '--pack-destination', outputDirectory],
    'npm pack',
  );
  const packInfo = JSON.parse(packed);
  const tarball = join(outputDirectory, packInfo[0].filename);
  const packagedFiles = packInfo[0].files.map((file) => file.path);
  const allowedDocs = new Set([
    'docs/adapters.md',
    'docs/core-api.md',
    'docs/native-reader.md',
    'docs/native-envelope.md',
    'docs/native-identities.md',
    'docs/native-matrix.md',
    'docs/native-writer.md',
    'docs/architecture.md',
    'docs/aud-009-xmind-desktop-validation.md',
    'docs/cli.md',
    'docs/decisions/ADR-0001-xmind-sdk.md',
    'docs/grammar.md',
    'docs/ir-specification.md',
    'docs/pmd-convergent.md',
    'docs/pmd-implemented-contract.md',
    'docs/quality-and-testing.md',
    'docs/schema-validation.md',
    'docs/style-system.md',
    'docs/user-guide.md',
    'docs/versioning-and-compatibility.md',
  ]);
  const unexpectedDocs = packagedFiles.filter(
    (file) => file.startsWith('docs/') && !allowedDocs.has(file),
  );
  if (unexpectedDocs.length > 0) {
    throw new Error(`El paquete incluye documentación no autorizada: ${unexpectedDocs.join(', ')}`);
  }
  const sourceMaps = packagedFiles.filter((file) => file.endsWith('.map'));
  if (sourceMaps.length > 0) {
    throw new Error(`El paquete incluye source maps sin fuentes: ${sourceMaps.join(', ')}`);
  }
  if (!packagedFiles.includes('dist/BUILD-MANIFEST.json')) {
    throw new Error('El paquete no incluye dist/BUILD-MANIFEST.json.');
  }
  const packedPackageJson = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8'));
  const expectedExports = ['.', './node', './browser'];
  if (
    JSON.stringify(Object.keys(packedPackageJson.exports ?? {})) !== JSON.stringify(expectedExports)
  ) {
    throw new Error('La superficie pública del paquete no coincide con TS-CORE-05.');
  }
  if (!readdirSync(outputDirectory).includes(packInfo[0].filename)) {
    throw new Error('npm pack no generó el tarball esperado.');
  }

  run(
    process.execPath,
    [npmCli, 'install', '--prefix', installDirectory, '--no-audit', '--no-fund', tarball],
    'clean package install',
  );

  const installedRoot = join(installDirectory, 'node_modules', 'xmind-md-ts');
  const manifest = JSON.parse(
    readFileSync(join(installedRoot, 'dist', 'BUILD-MANIFEST.json'), 'utf8'),
  );
  if (manifest.package !== 'xmind-md-ts' || manifest.version !== packedPackageJson.version) {
    throw new Error('El manifiesto de build no coincide con el paquete instalado.');
  }
  if (!manifest.sourceCommit || manifest.sourceCommit === 'unknown') {
    throw new Error('El manifiesto de build no identifica el commit de origen.');
  }

  const installedCli = join(installedRoot, 'bin', 'xmind-md.js');
  run(process.execPath, [installedCli, '--help'], 'CLI instalada --help');
  run(process.execPath, [installedCli, '--version'], 'CLI instalada --version');
  run(
    process.execPath,
    [installedCli, 'validate', join(packageRoot, 'examples', 'quick-start.md')],
    'validación del ejemplo desde la CLI instalada',
  );
  const smoke = [
    "import assert from 'node:assert/strict';",
    "const api = await import('xmind-md-ts');",
    "const node = await import('xmind-md-ts/node');",
    "const browser = await import('xmind-md-ts/browser');",
    `assert.equal(api.coreApiVersion, ${JSON.stringify(packedPackageJson.version)});`,
    "assert.equal(typeof api.projectNativeEnumerationTreeTable, 'function');",
    "assert.equal(typeof api.applyNativeOriginalEnumeration, 'function');",
    "assert.equal(typeof api.exportNativeTreeTablePmd, 'function');",
    "assert.equal(typeof api.editNativeTreeTablePmd, 'function');",
    "assert.equal(typeof api.restoreNativeTreeTablePmd, 'function');",
    "assert.equal(typeof node.exportXMindFile, 'function');",
    'assert.equal(api.exportXMindFile, undefined);',
    'assert.equal(browser.exportXMindFile, undefined);',
    "const source = api.parseMarkdown('# Root\\n\\n## Child\\n\\nText.');",
    'const result = api.importConvergentIr(source);',
    "assert.equal(result.candidate.sheets[0].root.children[0].title, 'Child');",
    "assert(result.coverage.every(r => ['equal', 'transformed'].includes(r.status)));",
    'assert.equal(await browser.createJsonBlob(source).text(), api.serializeIrJson(source));',
    'assert.equal(await browser.createSvgBlob(source).blob.text(), api.renderSvg(source).svg);',
    'const pmd = api.parsePmdConvergent(\'---\\npmd_version: "1.0.0"\\ncatalog: {id: xmind-md.study, version: "1.0.0"}\\n---\\n:::pmd\\nid: root\\nrole: legal.document_title\\n:::\\n# Root\\n\');',
    "assert.equal(pmd.candidate.origin, 'pmd-1.0');",
    'assert.equal(pmd.candidate.styleRecords[0].values.topic.text.font_size, 22);',
    'assert(api.validatePmdConvergentCandidate(JSON.parse(JSON.stringify(pmd.candidate))).valid);',
    "assert(pmd.coverage.every(r => ['equal', 'transformed'].includes(r.status)));",
  ].join('\n');
  run(
    process.execPath,
    ['--input-type=module', '-e', smoke],
    'installed public API by package name',
    { cwd: installDirectory },
  );
  const consumerPath = join(installDirectory, 'consumer.mts');
  writeFileSync(
    consumerPath,
    [
      "import { parseMarkdown, type IrDocument } from 'xmind-md-ts';",
      "import { createSvgBlob } from 'xmind-md-ts/browser';",
      "import { exportSvgFile } from 'xmind-md-ts/node';",
      "const ir: IrDocument = parseMarkdown('# Root');",
      'const blob: Blob = createSvgBlob(ir).blob;',
      "void exportSvgFile(ir, {outputPath: 'example.svg'});",
      'void blob;',
    ].join('\n'),
  );
  run(
    process.execPath,
    [
      join(packageRoot, 'node_modules', 'typescript', 'bin', 'tsc'),
      '--noEmit',
      '--strict',
      '--module',
      'NodeNext',
      '--target',
      'ES2022',
      '--lib',
      'ES2022,DOM',
      '--skipLibCheck',
      consumerPath,
    ],
    'installed TypeScript declaration consumer',
    { cwd: installDirectory },
  );
  run(
    process.execPath,
    [join(packageRoot, 'scripts', 'verify-browser.js'), '--installed-dir', installDirectory],
    'browser bundle from installed package',
  );
  const installedPmd = pathToFileURL(join(installedRoot, 'dist', 'src', 'pmd', 'index.js')).href;
  const pmdSmoke = [
    "import assert from 'node:assert/strict';",
    'const api = await import(process.argv[1]);',
    'const draft = api.parsePmdDraft(\'---\\npmd_version: "1.0.0"\\n---\\n# Root\\n\\n**Bold**.\\n\');',
    "assert.equal(draft.syntax.topics[0].title, 'Root');",
    "assert.equal(draft.projection.topics[0].content[0].runs[0].marks[0], 'strong');",
    "assert.equal(draft.normalized.sheet.root.title, 'Root');",
    'const styled = api.parsePmdDraft(\'---\\npmd_version: "1.0.0"\\ncatalog: {id: xmind-md.study, version: "1.0.0"}\\n---\\n:::pmd\\nid: root\\nrole: legal.document_title\\n:::\\n# Root\\n\');',
    "assert.equal(styled.effectiveStyles[0].values['topic.text.font_size'], 22);",
  ].join('\n');
  run(
    process.execPath,
    ['--input-type=module', '-e', pmdSmoke, installedPmd],
    'installed internal PMD draft entrypoint',
  );
  process.stdout.write('OK: package installed in a clean directory.\n');
} finally {
  rmSync(outputDirectory, { recursive: true, force: true });
}
