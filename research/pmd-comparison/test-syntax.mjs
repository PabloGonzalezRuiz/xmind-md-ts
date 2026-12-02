import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { parsePmdSyntax } from '../../dist/src/pmd/syntax.js';
import { collectPmdContentReferences } from '../../dist/src/pmd/content.js';
import { parsePmdDraft } from '../../dist/src/pmd/index.js';
const cases = JSON.parse(readFileSync('research/pmd-comparison/cases.json','utf8'));
const rows = cases.map(c=>{
 try { const syntax=parsePmdSyntax(c.source,'maps/shared.pmd.md'); return {id:c.id,accepted:true,syntax}; }
 catch(e){ return {id:c.id,accepted:false,code:e.code,message:e.message,line:e.line}; }
});
writeFileSync('pmd-syntax.json',JSON.stringify(rows,null,2));
// P18 is a Markdown inline reference: semantic content validation belongs to 04C.3.
for(const c of cases.filter(c=>c.id!=='P18')) assert.equal(rows.find(r=>r.id===c.id).accepted,c.accept,c.id);
const p=rows.find(r=>r.id==='P06').syntax;
assert.equal(p.topics.find(t=>t.id==='child').parent,'parent');
assert.equal(rows.find(r=>r.id==='P17').syntax.topics.length,1);
assert.deepEqual(rows.find(r=>r.id==='P14').syntax.topics[0].properties.structure.rows,[{cells:['a','b']}]);
// First semantic gate of 04C.3: P18 must be rejected only after parsing Markdown content.
assert.throws(()=>collectPmdContentReferences(rows.find(r=>r.id==='P18').syntax),{code:'PMD_CONTENT_REFERENCE',line:6});
for(const row of rows.filter(r=>r.accepted && r.id!=='P18')) collectPmdContentReferences(row.syntax);
const projected = cases.map(c=>{
 try { const draft=parsePmdDraft(c.source,'maps/shared.pmd.md'); return {id:c.id,accepted:true,draft}; }
 catch(e){ return {id:c.id,accepted:false,code:e.code,message:e.message,line:e.line}; }
});
writeFileSync('pmd-projection.json',JSON.stringify(projected,null,2));
for(const c of cases) assert.equal(projected.find(r=>r.id===c.id).accepted,c.accept,c.id);
const images=projected.find(r=>r.id==='P21').draft.projection;
assert.equal(images.assets.length,1);
assert.deepEqual(images.topics[0].content.map(b=>b.alt),['Image','Other']);
const previewPath='research/pmd-comparison/preview.pmd.md';
const preview=parsePmdDraft(readFileSync(previewPath,'utf8'),previewPath);
assert.deepEqual(preview,JSON.parse(readFileSync('research/pmd-comparison/preview.expected.json','utf8')));
