import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {importConvergentIr} from '../../../dist/src/index.js';
const load=p=>JSON.parse(readFileSync(p,'utf8'));
for(const file of ['convergence-content-results.json','convergence-style-results.json','convergence-groups-results.json']){
 const data=load(file);
 for(const candidate of Object.values(data)){
  const result=importConvergentIr(candidate.legacySource);
  assert(result.coverage.every(r=>r.status==='equal'||r.status==='transformed'));
  assert.deepEqual(result.candidate.legacySource,candidate.legacySource);
 }
}
const py=load('baselines/python/examples/ir/tree_table.json');
py.sheet.root_topic.content.push({type:'paragraph',text:'audit',unknown_future_field:123});
assert.throws(()=>importConvergentIr(py),/IR_CANONICAL_GAPS/);
assert(importConvergentIr(py,{allowSnapshotOnly:true}).coverage.some(r=>r.status==='snapshotOnly'));
