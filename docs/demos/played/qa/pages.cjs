// Together (two players), the decisions page and the opening card's side doors, on desktop and an emulated phone.
// Usage: serve the repo root on 8731, then  node qa/pages.cjs <outdir> [base-url]   (LIVE=1 to go through the proxy)
const {chromium,devices}=require('playwright');const w=ms=>new Promise(r=>setTimeout(r,ms));const O=(process.argv[2]||'.')+'/';const B=process.argv[3]||'http://127.0.0.1:8731/';
require('fs').mkdirSync(O,{recursive:true});
(async()=>{const b=await chromium.launch({proxy:process.env.LIVE&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});const fails=[];const need=(ok,what)=>{if(!ok)fails.push(what)};
 for(const [name,opt] of [['desk',{viewport:{width:1280,height:800}}],['phone',devices['iPhone 13']]]){const c=await b.newContext({...opt,ignoreHTTPSErrors:true});const p=await c.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())});
  await p.goto(B+'docs/demos/played/together.html');await w(1200);await p.screenshot({path:O+'tog-home-'+name+'.png'});need((await p.$$('.story')).length===5,name+' five stories');
  await p.click('.story:nth-child(5)');await w(700);await p.screenshot({path:O+'tog-story-'+name+'.png'});await p.click('#p1');await w(200);await p.click('.opt:nth-child(1)');await w(200);await p.click('#p2');await w(200);await p.click('.opt:nth-child(2)');await w(500);
  need(/differently/.test(await p.textContent('h2')),name+' reveal');need((await p.$$('.note')).length===2,name+' two notes');await p.screenshot({path:O+'tog-reveal-'+name+'.png',fullPage:true});
  await p.click('#clock');await w(2200);need(/0:5[78]/.test(await p.textContent('#t')),name+' clock runs '+await p.textContent('#t'));
  need(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),name+' together sideways');
  await p.goto(B+'docs/demos/ideas/');await w(1500);await p.screenshot({path:O+'work-'+name+'.png',fullPage:name==='desk'});need((await p.$$('article')).length===11,name+' eleven cards');
  need(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),name+' workshop sideways');
  const hrefs=await p.$$eval('.links a',a=>a.map(x=>x.href));for(const h of [...new Set(hrefs)]){const r=await c.request.get(h.split('?')[0]);if(r.status()>=400)fails.push('dead link '+h)}
  await p.goto(B+'docs/demos/unfolded/?v=2');await p.waitForFunction(()=>Game.state().hubReady,null,{timeout:40000});await w(800);await p.screenshot({path:O+'title-'+name+'.png'});
  need((await p.$$('#title .t-more a')).length===2,name+' side doors');need(/lived-experience/.test(await p.textContent('#title')),name+' notice');
  console.log(name,'errors',errs.length?errs:'none');need(!errs.length,name+' errors');await c.close()}
 await b.close();if(fails.length){console.log('FAILED',fails);process.exit(1)}console.log('pages ok')})();
