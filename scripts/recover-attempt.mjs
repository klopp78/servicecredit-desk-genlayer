// Recover only the known superseded controlled test agreement, after its real deadline.
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {privateKeyToAccount} from 'viem/accounts';
import {createClient,MessageType,encodeExternalMessageFeeParams} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {assertFinal} from '../src/core.js';
const root=new URL('../',import.meta.url),old=JSON.parse(await readFile(new URL('deployments/attempt-1.json',root))),live=JSON.parse(await readFile(new URL('deployments/live-proof.json',root)));
assert.equal(live.step,'paid');assert.equal(live.payment_verified,true);assert.equal(studionet.id,61999);
assert.equal(old.contract,'0x80eC5C5A6C555a601262497a4628090E7D7E227a');
const encrypted=await readFile('F:/codex/servicecredit-local/provider.dpapi','utf8');
const key=execFileSync('powershell.exe',['-NoProfile','-Command','$s=ConvertTo-SecureString ([Console]::In.ReadToEnd());$p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s);try{[Runtime.InteropServices.Marshal]::PtrToStringBSTR($p)}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}'],{input:encrypted,encoding:'utf8',env:{...process.env,PSModulePath:'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\Modules'}}).trim();
const client=createClient({chain:studionet,account:privateKeyToAccount(key)});
assert.equal(client.account.address.toLowerCase(),old.provider);
const path=new URL('deployments/attempt-1-recovery.json',root);
let recovery;try{recovery=JSON.parse(await readFile(path,'utf8'));}catch{recovery={contract:old.contract,agreement_id:old.agreement_id,transactions:[],scope:'Timeout recovery of superseded controlled test bond; not the submitted v1.1 workflow.'};}
const save=()=>writeFile(path,JSON.stringify(recovery,null,2)+'\n');
const read=(name,args)=>client.readContract({address:old.contract,functionName:name,args,transactionHashVariant:'latest-final'});
async function send(method,args,extra={}){
 let pending=recovery.pending;
 if(!pending){const req={address:old.contract,functionName:method,args,value:0n},e=await client.estimateTransactionFeesForWrite({...req,...extra});
 const oldFees=old.transactions.reduce((n,t)=>n+BigInt(t.fee_budget_wei||0),BigInt(old.pending?.fee_budget_wei||0)),newFees=live.transactions.reduce((n,t)=>n+BigInt(t.fee_budget_wei||0),0n),recoveryFees=recovery.transactions.reduce((n,t)=>n+BigInt(t.fee_budget_wei||0),0n);
 if(oldFees+newFees+recoveryFees+BigInt(e.feeValue)>10000000000000000n)throw Error('Aggregate fee budget cap reached.');
 const hash=await client.writeContract({...req,fees:{distribution:e.distribution,feeValue:e.feeValue,messageAllocations:e.messageAllocations}});pending=recovery.pending={method,hash,fee_budget_wei:e.feeValue.toString()};await save();console.log('Sent recovery',method,hash);}
 assert.equal(pending.method,method);const r=assertFinal(await client.waitForTransactionReceipt({hash:pending.hash,waitUntil:'finalized',fullTransaction:true,retries:80,interval:10000}));recovery.transactions.push({...pending,status:r.statusName,execution:r.txExecutionResultName});recovery.pending=null;await save();
}
let r=JSON.parse(await read('get_agreement',[old.agreement_id]));
assert.equal(r.terms.bond_wei,'1000000000000000');assert.equal(r.terms.customer,old.customer);
if(r.state!=='settled'){
 assert.equal(r.state,'challenged');assert.ok(Math.floor(Date.now()/1000)>=r.review_deadline);
 recovery.real_deadline=r.review_deadline;await save();await send('settle_agreement',[old.agreement_id]);r=JSON.parse(await read('get_agreement',[old.agreement_id]));
}
assert.equal(r.settlement.reason,'stalled_challenge_prior_review');assert.equal(r.settlement.recipient,old.customer);
const credit=BigInt(await read('credit_of',[old.customer]));
if(credit>0n){assert.equal(credit,1000000000000000n);if(!recovery.recipient_before_wei){recovery.recipient_before_wei=(await client.getBalance({address:old.customer})).toString();await save();}
 const policy=await client.getCurrentFeePolicy(),gasLimit=100000n,maxGasPrice=(BigInt(policy.receiptGasPrice)*12000n+9999n)/10000n,budget=gasLimit*maxGasPrice;
 await send('withdraw_credit',[old.customer],{totalMessageFees:budget,messageAllocations:[{messageType:MessageType.External,onAcceptance:false,recipient:old.customer,budget,feeParams:encodeExternalMessageFeeParams({gasLimit,maxGasPrice})}]});
}
recovery.recipient_after_wei=(await client.getBalance({address:old.customer})).toString();assert.equal(BigInt(recovery.recipient_after_wei)-BigInt(recovery.recipient_before_wei),1000000000000000n);assert.equal(await read('credit_of',[old.customer]),'0');
recovery.agreement=r;recovery.payment_verified=true;recovery.checked_at=new Date().toISOString();await save();console.log('Superseded bond recovered; fixed recipient balance increase verified.');
