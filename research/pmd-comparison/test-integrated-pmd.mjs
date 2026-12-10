import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {parsePmdConvergent,validatePmdConvergentCandidate} from '../../dist/src/index.js';

const cases=JSON.parse(readFileSync('pmd-differential-input.json','utf8'));
const baseline=JSON.parse(readFileSync('pmd-differential-typescript.json','utf8'));
const rows=[];
for(const c of cases){
  const prior=baseline.find(row=>row.id===c.id);
  if(!c.typescript){
    assert.throws(()=>parsePmdConvergent(c.source,c.path),{code:prior.code},c.id);
    rows.push({id:c.id,accepted:false,code:prior.code});continue;
  }
  const result=parsePmdConvergent(c.source,c.path);
  const candidate=result.candidate;
  assert.equal(candidate.origin,'pmd-1.0',c.id);
  assert.deepEqual(candidate.sheets[0],prior.draft.normalized.sheet,c.id);
  assert.deepEqual(candidate.assets,prior.draft.normalized.assets,c.id);
  assert(result.coverage.every(row=>['equal','transformed'].includes(row.status)),c.id);
  assert.deepEqual(validatePmdConvergentCandidate(JSON.parse(JSON.stringify(candidate))),{valid:true,diagnostics:[]},c.id);
  rows.push({id:c.id,accepted:true,coverage:result.coverage.length,topics:candidate.styleRecords.length,assets:candidate.assets.length});
}
const sample='research/pmd-comparison/preview.pmd.md';
const preview=parsePmdConvergent(readFileSync(sample,'utf8'),sample);
assert.deepEqual(validatePmdConvergentCandidate(JSON.parse(JSON.stringify(preview.candidate))),{valid:true,diagnostics:[]});
writeFileSync('pmd-integrated-preview.json',JSON.stringify(preview,null,2));
const report={cases:rows.length,accepted:rows.filter(r=>r.accepted).length,rejected:rows.filter(r=>!r.accepted).length,coverage:rows.reduce((sum,r)=>sum+(r.coverage??0),0),previewCoverage:preview.coverage.length,rows};
writeFileSync('pmd-integrated-report.json',JSON.stringify(report,null,2));
assert.equal(report.cases,39);
assert.equal(report.accepted,19);
assert.equal(report.rejected,20);
// Test a valid zero list start without altering the frozen differential corpus.
const zero=parsePmdConvergent('---\npmd_version: "1.0.0"\n---\n# Root\n\n0. Zero\n1. One\n');
assert.equal(zero.candidate.sheets[0].root.content[0].start,0);
assert.equal(validatePmdConvergentCandidate(zero.candidate).valid,true);
import {stdout} from 'node:process';
stdout.write(JSON.stringify({...report,rows:undefined},null,2)+'\n');
