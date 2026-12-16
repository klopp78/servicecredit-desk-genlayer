import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
const require=createRequire('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1215-218-0_26.1215.218.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/package.json');
const {chromium}=require('playwright');
const browser=await chromium.launch({headless:true,channel:'chrome'});
await mkdir('artifacts/screenshots',{recursive:true});
for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
 const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5181/');await page.getByRole('heading',{name:'Service agreements',exact:true}).waitFor();
 for(const view of ['Agreements','New agreement','Credits']){await page.getByRole('button',{name:view,exact:true}).click();await page.screenshot({path:`artifacts/screenshots/${name}-${view.replaceAll(' ','-')}.png`,fullPage:true});const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);if(overflow)throw Error(name+' '+view+' horizontal overflow');}
 if(errors.length)throw Error(errors.join('\n'));await page.close();
}
await browser.close();console.log('Desktop and 390px mobile: all three views render with no horizontal overflow or page errors.');
