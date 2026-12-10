import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import { setTimeout, clearTimeout } from 'node:timers';
import { setTimeout as delay } from 'node:timers/promises';

const document = { body: { dataset: { result: 'pending' }, textContent: '' }, createElement: () => ({}) };
const context = createContext({ document, setTimeout, clearTimeout });
runInContext('self = globalThis; window = globalThis;', context);
for (const path of ['node_modules/jszip/dist/jszip.min.js', 'node_modules/fflate/umd/index.js', 'browser-probe.js']) {
  try {
    runInContext(readFileSync(new URL(path, import.meta.url), 'utf8'), context, { filename: path, timeout: 5000 });
  } catch (error) {
    throw new Error(`${path}: ${String(error)}`, { cause: error });
  }
}
for (let i = 0; i < 100 && document.body.dataset.result === 'pending'; i++) await delay(50);
assert.equal(document.body.dataset.result, 'pass', document.body.textContent);
