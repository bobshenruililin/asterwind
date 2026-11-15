// Ask (One More Chair) and Say it (The 3:00 AM Seam): panels, limits, keyboard, what they change, the other way, again, phone.
// Usage: serve the repo root on 8731, then  node qa/verbs.cjs <outdir> [base-url]
const {chromium}=require('playwright');const w=ms=>new Promise(r=>setTimeout(r,ms));const O=process.argv[2]+'/';const B=process.argv[3]||'http://127.0.0.1:8731/';
(async()=>{const b=await chromium.launch({proxy:process.env.LIVE&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});const fails=[];const need=(ok,what)=>{if(!ok)fails.push(what);return ok};
 const page=async(ep,vp)=>{const p=await b.newPage({viewport:vp||{width:1280,height:720},ignoreHTTPSErrors:true});p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error')p.errs.push(m.text())});p.on('response',r=>{if(r.status()>=400)p.errs.push(r.status()+' '+r.url())});
  await p.goto(B+'docs/demos/played/scene.html?ep='+ep);await p.waitForFunction(()=>!document.getElementById('start').disabled,null,{timeout:60000});await p.click('#start');await p.waitForFunction(()=>FILMPLAY.state.phase!=='start');return p};
 const run=(p,ph)=>p.evaluate(ph=>{for(let n=0;n<9000&&FILMPLAY.state.phase!==ph;n++)FILMPLAY.step(1/15)},ph);
 const notes=p=>p.$$eval('#reflect .note',n=>n.map(x=>x.textContent));
 // One More Chair: ask two (ring, library), keyboard only, then extend
 let p=await page('scope');await run(p,'asking');await w(600);need(await p.isVisible('.verb-ask'),'ask panel');await p.screenshot({path:O+'ask-1.png'});
 need(await p.evaluate(()=>document.activeElement.classList.contains('verb-q')),'focus on first question');
 await p.click('.verb-q[data-id="ring"]');await w(400);await p.screenshot({path:O+'ask-2.png'});await p.click('.verb-q[data-id="owner"]');await w(300);
 need(await p.evaluate(()=>[...document.querySelectorAll('.verb-q')].every(b=>b.disabled)),'limit of two');need((await p.textContent('.verb-clock')).trim()==='5:38','clock 5:38');
 await p.keyboard.press('Enter');await w(300);need((await p.evaluate(()=>FILMPLAY.state.phase))==='decision','decision after ask');await w(1500);await p.screenshot({path:O+'ask-3-decision.png'});
 await p.evaluate(()=>FILMPLAY.commit('extend'));await run(p,'end');await w(800);let n=await notes(p);need(n.some(x=>/Mrs Okafor/.test(x))&&!n.some(x=>/could have asked me/.test(x)),'ring changes the note: '+n.join(' | '));await p.screenshot({path:O+'ask-4-notes.png'});
 // the other way keeps what you asked
 await p.click('#other');await w(500);await run(p,'end');await w(600);n=await notes(p);need(n.some(x=>/got lucky/.test(x)),'return without library: '+n.join(' | '));
 // again: asks afresh; decide without asking gives the original notes
 await p.click('#again');await run(p,'asking');await w(400);need(await p.evaluate(()=>FILMPLAY.state.known.length===0),'again clears');await p.click('.verb-go');await w(200);await p.evaluate(()=>FILMPLAY.commit('extend'));await run(p,'end');await w(600);n=await notes(p);need(n.some(x=>/could have asked me/.test(x)),'no questions: '+n.join(' | '));
 console.log('scope errors',p.errs.length?p.errs:'none');need(!p.errs.length,'scope errors');await p.close();
 // The Seam: choose spare, say it with "we have to"
 p=await page('seam');await run(p,'decision');await w(300);await p.evaluate(()=>FILMPLAY.commit('backup'));await run(p,'saying');await w(600);need(await p.isVisible('.verb-say'),'say panel');await p.screenshot({path:O+'say-1.png'});
 need(await p.isDisabled('.verb-go'),'say disabled until composed');
 await p.click('.verb-row:nth-child(1) .verb-strip:nth-child(1)');await p.click('.verb-row:nth-child(2) .verb-strip:nth-child(2)');await p.click('.verb-row:nth-child(3) .verb-strip:nth-child(1)');await w(200);await p.screenshot({path:O+'say-2.png'});
 await p.click('.verb-go');await w(500);await p.screenshot({path:O+'say-3.png'});const cap1=await p.textContent('#cap .line');need(/We have to use the spare/.test(cap1),'your sentence is spoken: '+cap1);
 await p.evaluate(()=>{for(let n=0;n<120;n++)FILMPLAY.step(1/15)});await w(300);const cap2=await p.textContent('#cap .line');need(/Who’s “we”/.test(cap2),'Julian answers the sentence: '+cap2);await p.screenshot({path:O+'say-4.png'});
 await run(p,'end');await w(700);n=await notes(p);need(n.some(x=>/It was you/.test(x)),'hide note: '+n.join(' | '));await p.screenshot({path:O+'say-5-notes.png'});
 await p.click('#other');await w(400);await run(p,'saying');await w(400);need((await p.textContent('.verb-kicker')).includes('Mara'),'other way asks for Mara');
 await p.evaluate(()=>{Verbs.open.pick(0,0);Verbs.open.pick(1,0);Verbs.open.pick(2,1)});await p.click('.verb-go');await run(p,'end');await w(600);n=await notes(p);need(n.some(x=>/risk before, not after/.test(x)),'honest note: '+n.join(' | '));
 console.log('seam errors',p.errs.length?p.errs:'none');need(!p.errs.length,'seam errors');await p.close();
 // phone portrait
 p=await page('seam',{width:390,height:844});await run(p,'decision');await p.evaluate(()=>FILMPLAY.commit('repair'));await run(p,'saying');await w(600);await p.screenshot({path:O+'say-phone.png'});need(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),'phone no sideways scroll');await p.close();
 p=await page('scope',{width:844,height:390});await run(p,'asking');await w(600);await p.screenshot({path:O+'ask-landscape.png'});await p.close();
 await b.close();if(fails.length){console.log('FAILED',fails);process.exit(1)}console.log('verbs ok')})();
