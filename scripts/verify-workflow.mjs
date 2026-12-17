// Independently re-read public receipts and records. Never loads a key or writes on-chain.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createClient,abi} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {createHash} from 'node:crypto';
import {assertFinal,canonical} from '../src/core.js';
const root=new URL('../',import.meta.url),proof=JSON.parse(await readFile(new URL('deployments/live-proof.json',root))),config=JSON.parse(await readFile(new URL('public/deployment.json',root))),client=createClient({chain:studionet});
assert.equal(config.address,proof.contract);assert.equal(config.agreement_id,proof.agreement_id);assert.equal(proof.step,'paid');assert.equal(proof.payment_verified,true);assert.equal(proof.pending,null);assert.equal(BigInt(proof.recipient_after_wei)-BigInt(proof.recipient_before_wei),1000000000000000n);
const hash=s=>createHash('sha256').update(s).digest('hex');
const result={checked_at:new Date().toISOString(),address:config.address,agreement_id:proof.agreement_id,transactions:[],scope:proof.scope};
for(const saved of proof.transactions){
 const tx=assertFinal(await client.waitForTransactionReceipt({hash:saved.hash,waitUntil:'finalized',fullTransaction:true,retries:6,interval:10000}));
 assert.equal(tx.to_address.toLowerCase(),config.address.toLowerCase());assert.equal(tx.from_address.toLowerCase(),saved.sender);
 assert.equal(BigInt(tx.fees.userValue),BigInt(saved.user_value_wei));
 const call=abi.calldata.decode(Uint8Array.from(tx.data.calldata.raw));assert.equal(call.get(''),saved.method);const args=call.get('args');
 if(saved.method==='create_agreement'){assert.equal(args[1],'1000000000000000');assert.equal(args[2],proof.nonce);assert.equal(canonical(JSON.parse(args[0])),canonical(proof.terms));}else if(saved.method==='withdraw_credit')assert.equal(args[0],proof.customer);else assert.equal(args[0],proof.agreement_id);
 const leader=tx.consensus_data.leader_receipt.find(r=>r.mode==='leader'&&r.node_config.address.toLowerCase()===tx.last_leader.toLowerCase());assert.equal(leader.execution_result,'SUCCESS');
 result.transactions.push({method:saved.method,hash:saved.hash,sender:saved.sender,status:tx.statusName,execution:tx.txExecutionResultName});
 await new Promise(r=>setTimeout(r,7000));
}
assert.deepEqual(result.transactions.map(t=>t.method),['create_agreement','accept_agreement','file_claim','assess_claim','challenge_claim','assess_claim','settle_agreement','withdraw_credit']);
const r=JSON.parse(await client.readContract({address:config.address,functionName:'get_agreement',args:[proof.agreement_id],transactionHashVariant:'latest-final'}));
assert.equal(r.state,'settled');assert.equal(r.settlement.verdict,'compensate');assert.equal(r.settlement.recipient,proof.customer);assert.equal(r.settlement.amount_wei,'1000000000000000');assert.equal(r.rounds.length,2);
for(const round of r.rounds){assert.equal(round.result.verdict,'compensate');const {review_hash,...review}=round;assert.equal(review_hash,hash(canonical(review)));assert.equal(round.result.bundle_hash,hash(canonical(round.bundle)));for(const finding of round.result.findings){assert.equal(finding.status,200);assert.equal(finding.sha256,hash(finding.body));assert.equal(finding.sha256,finding.expected_sha256);assert.equal(finding.quote,JSON.parse(finding.body).report);}}
assert.equal(await client.readContract({address:config.address,functionName:'credit_of',args:[proof.customer],transactionHashVariant:'latest-final'}),'0');
result.state=r.state;result.verdict=r.settlement.verdict;result.recipient=proof.customer;result.payment_observation={before_wei:proof.recipient_before_wei,after_wei:proof.recipient_after_wei,delta_wei:'1000000000000000',sponsor_is_not_recipient:proof.provider!==proof.customer};
await writeFile(new URL('deployments/workflow-verification.json',root),JSON.stringify(result,null,2)+'\n');console.log('Verified all eight successful finalized transactions, source commitments, immutable rounds, settlement and exhausted fixed-recipient credit.');
