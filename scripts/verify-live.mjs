// Read-only network verification; no credentials or transaction submission.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createClient} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {assertFinal,canonical} from '../src/core.js';
const root=new URL('../',import.meta.url),config=JSON.parse(await readFile(new URL('public/deployment.json',root))),client=createClient({chain:studionet});
const sha=s=>createHash('sha256').update(s).digest('hex'),norm=s=>s.replace(/\r\n/g,'\n').trimEnd();
const source=norm(await readFile(new URL('contracts/service_credit.py',root),'utf8'));
assert.equal(norm(await client.getContractCode(config.address)),source);
assert.equal(await client.readContract({address:config.address,functionName:'get_version',args:[],transactionHashVariant:'latest-final'}),'servicecredit.v1.1');
const tx=assertFinal(await client.waitForTransactionReceipt({hash:config.deployment_tx,waitUntil:'finalized',fullTransaction:true,retries:10,interval:10000}));
const result={checked_at:new Date().toISOString(),chain_id:61999,address:config.address,source_sha256:sha(source),source_matched:true,deployment_tx:config.deployment_tx,deployment_status:tx.statusName,execution:tx.txExecutionResultName,scope:'Controlled testnet demonstration. No real service, organic users or mainnet assets.'};
if(config.agreement_id){const r=JSON.parse(await client.readContract({address:config.address,functionName:'get_agreement',args:[config.agreement_id],transactionHashVariant:'latest-final'}));assert.equal(r.id,config.agreement_id);const {record_hash,...body}=r;assert.equal(record_hash,sha(canonical(body)));assert.equal(r.terms_hash,sha(canonical(r.terms)));for(const round of r.rounds){const {review_hash,...review}=round;assert.equal(review_hash,sha(canonical(review)));assert.equal(round.result.bundle_hash,sha(canonical(round.bundle)));for(const f of round.result.findings){if(f.body)assert.equal(f.sha256,sha(f.body));}}result.agreement=r;}
await writeFile(new URL('deployments/source-proof.json',root),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
