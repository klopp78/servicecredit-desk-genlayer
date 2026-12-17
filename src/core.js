export const VERSION='servicecredit.v1.1';
export function canonical(v){if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));}
export function assertFinal(r){if(r?.statusName!=='FINALIZED'||r?.lifecycle?.state!=='finalized'||r?.lifecycle?.outcome!=='accepted'||r?.txExecutionResultName!=='FINISHED_WITH_RETURN')throw Error('Transaction execution is not verified. Inspect before retrying.');return r;}
export function exactAmount(raw){if(!/^(0|[1-9][0-9]*)(\.[0-9]{1,18})?$/.test(raw))throw Error('Enter a positive amount with at most 18 decimals.');const [a,b='']=raw.split('.');const n=BigInt(a)*10n**18n+BigInt(b.padEnd(18,'0'));if(n<=0n||n>10n**18n)throw Error('Bond must be positive and no more than 1 test GEN.');return n;}
export function address(v){if(!/^0x[0-9a-fA-F]{40}$/.test(v)||/^0x0{40}$/i.test(v))throw Error('A nonzero wallet or contract address is required.');return v.toLowerCase();}
export function expectedState(method){return ({accept_agreement:['active'],file_claim:['claimed'],assess_claim:['reviewed','resolved'],challenge_claim:['challenged'],settle_agreement:['settled']})[method];}
export function verifyCreated(record,id,provider,customer,amount,terms){if(record.id!==id||record.state!=='offered'||record.terms.provider!==address(provider)||record.terms.customer!==address(customer)||record.terms.bond_wei!==amount.toString()||Object.keys(terms).some(k=>canonical(record.terms[k])!==canonical(terms[k])))throw Error('Created agreement does not match this exact transaction.');return record;}
export function preflight(method,r,caller,now=Math.floor(Date.now()/1000)){
 const t=r.terms,state=r.state,party=address(caller);
 if(method==='accept_agreement'&&(party!==t.customer||state!=='offered'||now>=t.accept_deadline))throw Error('Only the named customer can accept an open offer.');
 if(method==='file_claim'&&(party!==t.customer||state!=='active'||now>=t.claim_deadline))throw Error('Only the named customer can file an active claim.');
 if(method==='challenge_claim'&&(![t.customer,t.provider].includes(party)||state!=='reviewed'||now>=r.challenge_deadline))throw Error('Only a named party can challenge within the open window.');
 if(method==='assess_claim'&&(!['claimed','challenged'].includes(state)||now>=r.review_deadline))throw Error('No open claim or challenge is available for review.');
 if(method==='settle_agreement'&&!(state==='resolved'||state==='reviewed'&&now>=r.challenge_deadline||state==='challenged'&&now>=r.review_deadline||state==='claimed'&&now>=r.review_deadline||state==='offered'&&now>=t.accept_deadline||state==='active'&&now>=t.claim_deadline))throw Error('The agreement is not yet settleable.');
}
export function verifySavedTerminal(r,p){
 if(r?.statusName!=='FINALIZED'||r?.lifecycle?.state!=='finalized')throw Error('The saved transaction is not terminal; no new write is enabled.');
 if(r.to_address?.toLowerCase()!==p.contract.toLowerCase()||p.account&&r.from_address?.toLowerCase()!==p.account.toLowerCase())throw Error('Saved transaction identity mismatch.');
 return r.lifecycle.outcome==='accepted'&&r.txExecutionResultName==='FINISHED_WITH_RETURN';
}
