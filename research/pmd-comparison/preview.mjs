import { readFileSync } from 'node:fs';
import process from 'node:process';
import { parsePmdDraft } from '../../dist/src/pmd/index.js';

const path = process.argv[2] ?? 'research/pmd-comparison/preview.pmd.md';
try {
  const result = parsePmdDraft(readFileSync(path, 'utf8'), path);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
} catch (error) {
  process.stderr.write(JSON.stringify({ code: error.code, line: error.line, message: error.message }, null, 2) + '\n');
  process.exitCode = 1;
}
