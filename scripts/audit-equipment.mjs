import {readFile,writeFile} from 'node:fs/promises';
const records=JSON.parse(await readFile('lib/equipment/official.json','utf8'));
const results=[];let cursor=0;
async function worker(){while(cursor<records.length){const p=records[cursor++];try{const r=await fetch(p.imageUrl,{signal:AbortSignal.timeout(20000)});await r.body?.cancel();results.push({id:p.id,status:r.status,image:r.headers.get('content-type')?.startsWith('image/')===true})}catch(e){results.push({id:p.id,status:null,error:e.message})}}}
await Promise.all(Array.from({length:5},worker));
const report={checkedAt:new Date().toISOString(),total:records.length,passed:results.filter(r=>r.status===200&&r.image).length,failures:results.filter(r=>r.status!==200||!r.image)};
await writeFile('lib/equipment/image-audit.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
