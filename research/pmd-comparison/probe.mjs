import { readFileSync, writeFileSync } from 'node:fs';
import { parseMarkdown, validateIrDocumentComplete } from '../../dist/src/index.js';
const cases = JSON.parse(readFileSync('research/pmd-comparison/cases.json', 'utf8'));
const rows = cases.map((c) => {
  try {
    const ir = parseMarkdown(c.source, { mode: 'strict', sourcePath: 'maps/shared.pmd.md' });
    const validation = validateIrDocumentComplete(ir);
    return { id: c.id, accepted: validation.valid, ir, validation };
  } catch (e) {
    return { id: c.id, accepted: false, error: e.name, message: e.message, code: e.code };
  }
});
writeFileSync('pmd-typescript.json', JSON.stringify(rows, null, 2));
