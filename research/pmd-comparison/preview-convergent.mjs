import {readFileSync} from 'node:fs';
import process from 'node:process';
import {parsePmdConvergent} from '../../dist/src/index.js';

const path=process.argv[2]??'research/pmd-comparison/preview.pmd.md';
try {process.stdout.write(JSON.stringify(parsePmdConvergent(readFileSync(path,'utf8'),path),null,2)+'\n');}
catch(error){process.stderr.write(JSON.stringify({code:error.code,line:error.line,message:error.message,details:error.details},null,2)+'\n');process.exitCode=1;}
