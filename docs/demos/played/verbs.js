/* Verbs: the things a leader does besides choosing, as untimed controls inside a played story.
   - ask (before the decision): a few questions, fewer than you'd like. What you learn changes what people say and
     do inside either outcome, and the notes they leave. It never adds an outcome and never makes one free.
   - say (after the decision): you put the decision into words from paper strips. Owning it, hiding behind "we",
     a promise you can keep and an honest "I can't promise" are all sayable; the person answers the sentence.
   Both are plain buttons: pointer, touch and keyboard work the same, and nothing is on a clock.
   The scene (scene.js) decides when they open and what the result changes; this file only draws them. */
(function(root){
'use strict';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let open=null;// {kind, finish(result), auto()}
function mount(kind,label){const host=document.getElementById('screen')||document.body;host.querySelector('.verb-panel')?.remove();
 const p=el('section','verb-panel verb-'+kind);p.setAttribute('aria-label',label);p.tabIndex=-1;host.append(p);document.body.classList.add('verb-open');return p}
function close(p){p.remove();document.body.classList.remove('verb-open');open=null}

/* spec: {kicker, title, limit, clock:[h,m], minutes, questions:[{id,to,ask,who,answer}]}
   io.answer(q) shows the answer in the scene (caption, attention); resolves with the set of ids asked. */
function ask(spec,io={}){return new Promise(res=>{const asked=[];let mins=0;const p=mount('ask',spec.title);
 const head=el('header');const clock=el('span','verb-clock');const t=el('div');t.append(el('p','verb-kicker',spec.kicker||''),el('h2',null,spec.title));head.append(t,clock);
 const left=el('p','verb-left');left.setAttribute('aria-live','polite');const list=el('div','verb-qs');const go=el('button','verb-go');
 const tick=()=>{if(spec.clock){const m=spec.clock[1]+mins;clock.textContent=spec.clock[0]+':'+String(m).padStart(2,'0')}
  const n=spec.limit-asked.length;left.textContent=n>0?(n===spec.limit?`You have time for ${n===1?'one question':n===2?'two questions':n+' questions'}, not all ${spec.questions.length===4?'four':spec.questions.length}.`:`Time for ${n===1?'one more':n+' more'}.`):'That’s all the time there is.';
  go.textContent=asked.length?(n>0?'Decide now':'Decide'):'Decide without asking';
  list.querySelectorAll('button').forEach(b=>{b.disabled=n<=0||asked.includes(b.dataset.id);b.classList.toggle('asked',asked.includes(b.dataset.id))})};
 for(const q of spec.questions){const b=el('button','verb-q');b.dataset.id=q.id;b.append(el('small',null,'Ask '+q.to),el('span',null,q.ask));
  b.onclick=()=>{if(asked.includes(q.id)||asked.length>=spec.limit)return;asked.push(q.id);mins+=spec.minutes||0;io.answer&&io.answer(q);tick();(asked.length>=spec.limit?go:list.querySelector('button:not(:disabled)')||go).focus({preventScroll:true})};list.append(b)}
 const finish=()=>{close(p);res(asked.slice())};go.onclick=finish;
 p.append(head,left,list,go);tick();open={kind:'ask',finish,auto:finish,pick:id=>list.querySelector(`[data-id="${id}"]`)?.click()};
 setTimeout(()=>list.querySelector('button')?.focus({preventScroll:true}),60)})}

/* spec: {to, title, rows:[{label, strips:[{text, tag}]}]}; resolves {text, tags:[...]} */
function say(spec,io={}){return new Promise(res=>{const sel=spec.rows.map(()=>null);const p=mount('say',spec.title);
 const head=el('header');const t=el('div');t.append(el('p','verb-kicker','You’ve decided. Now say it to '+spec.to+'.'),el('h2',null,spec.title));head.append(t);
 const rows=el('div','verb-rows');const said=el('p','verb-said');said.setAttribute('aria-live','polite');const go=el('button','verb-go','Say it');go.disabled=true;
 const compose=()=>{const text=sel.map((s,i)=>s==null?'':spec.rows[i].strips[s].text).filter(Boolean).join(' ');said.textContent=text||'Pick one strip from each row.';said.classList.toggle('empty',!text);go.disabled=sel.some(s=>s==null);return text};
 spec.rows.forEach((r,ri)=>{const row=el('div','verb-row');row.setAttribute('role','group');row.setAttribute('aria-label',r.label);row.append(el('span','verb-label',r.label));const box=el('div','verb-strips');
  r.strips.forEach((s,si)=>{const b=el('button','verb-strip',s.text);b.style.setProperty('--r',(((ri*3+si*5)%5)-2)*.5+'deg');b.setAttribute('aria-pressed','false');
   b.onclick=()=>{sel[ri]=si;box.querySelectorAll('button').forEach((x,k)=>x.setAttribute('aria-pressed',String(k===si)));io.tap&&io.tap();compose()};box.append(b)});
  row.append(box);rows.append(row)});
 const finish=()=>{if(sel.some(s=>s==null))return;const text=compose(),tags=sel.map((s,i)=>spec.rows[i].strips[s].tag).filter(Boolean);close(p);res({text,tags})};go.onclick=finish;
 p.append(head,rows,said,go);compose();
 open={kind:'say',finish,auto(){sel.forEach((s,i)=>{if(s==null)sel[i]=0});finish()},pick(ri,si){rows.children[ri]?.querySelectorAll('button')[si]?.click()}};
 setTimeout(()=>rows.querySelector('button')?.focus({preventScroll:true}),60)})}

root.Verbs={ask,say,get open(){return open},cancel(){const p=document.querySelector('.verb-panel');if(p)close(p)}};
})(typeof window==='object'?window:globalThis);
