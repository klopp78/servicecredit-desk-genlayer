// Authorized controlled Studionet integration test. Never reads a browser or user wallet key.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts';
import {createClient,MessageType,encodeExternalMessageFeeParams} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {assertFinal,canonical,verifyCreated} from '../src/core.js';
if(process.platform!=='win32')throw Error('This operator harness uses Windows user encryption; use your own signing wallet elsewhere.');
const root=new URL('../',import.meta.url),config=JSON.parse(await readFile(new URL('public/deployment.json',root))),rpc=studionet.rpcUrls.default.http[0];
assert.equal(studionet.id,61999);assert.equal(rpc,'https://studio.genlayer.com/api');
const local='F:/codex/servicecredit-local';await mkdir(local,{recursive:true});
const psEnv={...process.env,PSModulePath:'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\Modules'};
function protect(s){return execFileSync('powershell.exe',['-NoProfile','-Command','$v=[Console]::In.ReadToEnd();ConvertFrom-SecureString (ConvertTo-SecureString $v -AsPlainText -Force)'],{input:s,encoding:'utf8',env:psEnv}).trim();}
function unprotect(s){return execFileSync('powershell.exe',['-NoProfile','-Command','$s=ConvertTo-SecureString ([Console]::In.ReadToEnd());$p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s);try{[Runtime.InteropServices.Marshal]::PtrToStringBSTR($p)}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}'],{input:s,encoding:'utf8',env:psEnv}).trim();}
async function actor(name){const f=local+'/'+name+'.dpapi';let key;if(existsSync(f))key=unprotect(await readFile(f,'utf8'));else{key=generatePrivateKey();await writeFile(f,protect(key),{mode:0o600});}return createClient({chain:studionet,account:privateKeyToAccount(key)});}
const provider=await actor('provider'),customer=await actor('customer'),reader=createClient({chain:studionet});
const progressPath=new URL('deployments/live-proof.json',root);let proof=existsSync(progressPath)?JSON.parse(await readFile(progressPath,'utf8')):{chain_id:61999,contract:config.address,provider:provider.account.address.toLowerCase(),customer:customer.account.address.toLowerCase(),scope:'Controlled fictional SLA demonstration, both operator-owned wallets. Not real incident data, users or mainnet assets.',transactions:[],step:'new'};
assert.equal(proof.provider,provider.account.address.toLowerCase());assert.equal(proof.customer,customer.account.address.toLowerCase());
assert.equal(proof.contract,config.address);
const archivedPath=new URL('deployments/attempt-1.json',root);
const archived=existsSync(archivedPath)?JSON.parse(await readFile(archivedPath,'utf8')):null;
const archivedFees=archived?archived.transactions.reduce((n,t)=>n+BigInt(t.fee_budget_wei||0),BigInt(archived.pending?.fee_budget_wei||0)):0n;
const save=()=>writeFile(progressPath,JSON.stringify(proof,null,2)+'\n');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function paced(fn){for(let i=0;i<4;i++){try{return await fn();}catch(e){if(!/rate limit/i.test(e.message))throw e;await pause(65000);}}throw Error('Public RPC rate limit persists; no duplicate transaction was sent.');}
async function read(name,args){return paced(()=>reader.readContract({address:config.address,functionName:name,args,transactionHashVariant:'latest-final'}));}
const get=async()=>JSON.parse(await read('get_agreement',[proof.agreement_id]));
async function receipt(client,hash){return assertFinal(await paced(()=>client.waitForTransactionReceipt({hash,waitUntil:'finalized',fullTransaction:true,retries:80,interval:10000})));}
async function send(client,method,args,value=0n,expectedFailure=false,extra={}){
 if(proof.transactions.some(x=>x.method===method&&x.label===(expectedFailure?'negative':'positive')))return;
 const label=expectedFailure?'negative':'positive',request={address:config.address,functionName:method,args,value};
 let pending=proof.pending;
 if(pending){assert.equal(pending.method,method);assert.equal(pending.label,label);}else{
 const estimate=await paced(()=>client.estimateTransactionFeesForWrite({...request,...extra}));
 const spent=proof.transactions.reduce((n,x)=>n+BigInt(x.fee_budget_wei||0),archivedFees);
 if(BigInt(estimate.feeValue)>5000000000000000n||spent+BigInt(estimate.feeValue)>10000000000000000n)throw Error('0.01 test GEN aggregate fee cap exceeded; stopped before signing.');
 if(value>1000000000000000n)throw Error('0.001 test GEN bond cap exceeded.');
 const hash=await paced(()=>client.writeContract({...request,fees:{distribution:estimate.distribution,feeValue:estimate.feeValue,messageAllocations:estimate.messageAllocations}}));
 proof.pending=pending={method,label,hash,fee_budget_wei:estimate.feeValue.toString()};await save();console.log('Sent',method,hash);}
 const raw=await paced(()=>client.waitForTransactionReceipt({hash:pending.hash,waitUntil:'finalized',fullTransaction:true,retries:80,interval:10000}));
 if(expectedFailure){assert.equal(raw.statusName,'FINALIZED');assert.notEqual(raw.txExecutionResultName,'FINISHED_WITH_RETURN');}else assertFinal(raw);
 proof.transactions.push({...pending,sender:client.account.address.toLowerCase(),status:raw.statusName,execution:raw.txExecutionResultName,user_value_wei:value.toString(),fees:raw.fees});proof.pending=null;await save();await pause(4000);
}
if(proof.step==='new'){
 for(const client of [provider,customer]){
  const balance=await paced(()=>reader.getBalance({address:client.account.address}));
  if(balance<20000000000000000n)await paced(()=>reader.request({method:'sim_fundAccount',params:[client.account.address,'0x'+(20000000000000000n).toString(16)]}));
 }
 const body=await (await fetch('https://klopp78.github.io/servicecredit-desk-genlayer/fixtures/demo-incident.json')).text(),doc=JSON.parse(body),now=Math.floor(Date.now()/1000);
 proof.refs=[{url:'https://klopp78.github.io/servicecredit-desk-genlayer/fixtures/demo-incident.json',sha256:createHash('sha256').update(body).digest('hex')}];
 proof.terms={customer:proof.customer,service:doc.service,definition:'All requests to the named API fail due to service unavailability. Planned maintenance and degraded-but-available operation do not qualify.',period_start:doc.started_at-3600,period_end:now+86400,threshold_seconds:600,sources:proof.refs.map(x=>x.url),challenge_seconds:600};
 proof.nonce='controlled-sdk-20261216-1';proof.agreement_id=await read('preview_id',[proof.provider,proof.nonce]);proof.step='prepared';await save();
}
if(proof.step==='prepared'){
 await send(provider,'create_agreement',[canonical(proof.terms),'1000000000000000',proof.nonce],1000000000000000n);
 const r=await get();verifyCreated(r,proof.agreement_id,proof.provider,proof.customer,1000000000000000n,proof.terms);proof.step='created';await save();
}
if(proof.step==='created'){
 const r=await get();await send(customer,'accept_agreement',[proof.agreement_id,r.terms_hash]);assert.equal((await get()).state,'active');proof.step='accepted';await save();
}
if(proof.step==='accepted'){
 await send(customer,'file_claim',[proof.agreement_id,'demo-001',canonical(proof.refs)]);assert.equal((await get()).state,'claimed');proof.step='claimed';await save();
}
if(proof.step==='claimed'){
 await send(provider,'assess_claim',[proof.agreement_id]);const r=await get();assert.equal(r.state,'reviewed');assert.equal(r.rounds[0].result.verdict,'compensate');proof.step='reviewed';await save();
}
if(proof.step==='reviewed'){
 await send(provider,'challenge_claim',[proof.agreement_id,'Confirm this is an unplanned outage, not partial degradation.',canonical(proof.refs)]);assert.equal((await get()).state,'challenged');proof.step='challenged';await save();
}
if(proof.step==='challenged'){
 // Same method in a second round must retain a distinct transaction label.
 const old=proof.transactions.find(x=>x.method==='assess_claim'&&x.label==='positive');if(old)old.label='initial';await save();
 await send(provider,'assess_claim',[proof.agreement_id]);const r=await get();assert.equal(r.state,'resolved');assert.equal(r.rounds.length,2);assert.equal(r.rounds[1].result.verdict,'compensate');proof.step='resolved';await save();
}
if(proof.step==='resolved'){
 await send(provider,'settle_agreement',[proof.agreement_id]);const r=await get();assert.equal(r.state,'settled');assert.equal(r.settlement.recipient,proof.customer);assert.equal(await read('credit_of',[proof.customer]),'1000000000000000');proof.step='settled';await save();
}
if(proof.step==='settled'){
 // Sponsor is not the recipient; balance delta excludes the sponsor's fees.
 proof.recipient_before_wei=(await reader.getBalance({address:proof.customer})).toString();await save();
 const policy=await provider.getCurrentFeePolicy(),gasLimit=100000n,maxGasPrice=(BigInt(policy.receiptGasPrice)*12000n+9999n)/10000n,budget=gasLimit*maxGasPrice;
 await send(provider,'withdraw_credit',[proof.customer],0n,false,{totalMessageFees:budget,messageAllocations:[{messageType:MessageType.External,onAcceptance:false,recipient:proof.customer,budget,feeParams:encodeExternalMessageFeeParams({gasLimit,maxGasPrice})}]});
 proof.recipient_after_wei=(await reader.getBalance({address:proof.customer})).toString();assert.equal(BigInt(proof.recipient_after_wei)-BigInt(proof.recipient_before_wei),1000000000000000n);assert.equal(await read('credit_of',[proof.customer]),'0');proof.payment_verified=true;proof.step='paid';await save();
}
proof.agreement=await get();proof.checked_at=new Date().toISOString();await save();
config.agreement_id=proof.agreement_id;config.status='controlled_workflow_paid';await writeFile(new URL('public/deployment.json',root),JSON.stringify(config,null,2)+'\n');
console.log(JSON.stringify({step:proof.step,agreement_id:proof.agreement_id,payment_verified:proof.payment_verified,transactions:proof.transactions.length}));
