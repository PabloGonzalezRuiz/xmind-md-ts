import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { parsePmdDraft } from '../../dist/src/pmd/index.js';

const source = '---\npmd_version: "1.0.0"\ncatalog: {id: xmind-md.study, version: "1.0.0"}\n---\n:::pmd\nid: root\nrole: demo\n:::\n# Raíz\n';
const rule = (id, style, priority = 1) => ({ id, kind: 'semantic', match: { semantic_role: 'demo' }, priority, style_ref: style });
const catalog = {
  catalog_id: 'xmind-md.study', catalog_version: '1.0.0', roles: [{ id: 'demo' }],
  styles: [
    { id: 'size', properties: { topic: { text: { font_size: 16 } } } },
    { id: 'color', properties: { topic: { text: { color: '#123456' } } } },
    { id: 'other', properties: { topic: { text: { color: '#654321' } } } },
  ],
  rules: [rule('r-size', 'size'), rule('r-color', 'color')],
};
const read = (rules, text = source) => parsePmdDraft(text, 'synthetic.pmd.md', { catalog: { ...catalog, rules } }).effectiveStyles[0];
const first = read(catalog.rules);
assert.equal(first.values['topic.text.font_size'], 16);
assert.equal(first.values['topic.text.color'], '#123456');
assert.deepEqual(first, read([...catalog.rules].reverse()));
const unequalPriority = read([rule('r-size', 'size', 1), rule('r-color', 'color', 2)]);
assert.equal(unequalPriority.values['topic.text.color'], '#123456');
assert.equal(unequalPriority.values['topic.text.font_size'], undefined);
assert.throws(() => read([rule('r-color', 'color'), rule('r-other', 'other')]), { code: 'PMD_STYLE_RESOLUTION' });
const reset = read(catalog.rules, source.replace('role: demo', 'role: demo\nstyle_overrides: {topic: {text: {color: null}}}'));
assert.equal(reset.values['topic.text.color'], undefined);
assert.equal(reset.provenance['topic.text.color'].reset, true);
assert.throws(() => read([{ ...rule('r-color', 'color'), match: { unknown_field: 'demo' } }]), { code: 'PMD_STYLE_RESOLUTION' });
writeFileSync(new URL('report-rules.json', import.meta.url), JSON.stringify({
  independentEqualPriority: true, deterministicOrder: true, lowerPriorityDisjointPropertyOmitted: true,
  equalPriorityConflictRejected: true, resetWithoutDefaultAbsent: true, unknownPredicateRejected: true,
}, null, 2));
