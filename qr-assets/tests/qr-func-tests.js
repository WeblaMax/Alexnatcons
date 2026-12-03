// Teste automate pentru pagina /qr/ (Playwright). Pornește întâi un server static din rădăcina proiectului:
//   python3 -m http.server 8150   apoi:   node qr-assets/tests/qr-func-tests.js
// „alexnatcons.md” și Google Maps sunt simulate local (nu se fac cereri reale).
const {chromium}=require('playwright');
const BASE='http://localhost:8150/qr/';const Q='?utm_source=flyer&utm_medium=print&utm_campaign=flyer';
const MAPS='https://www.google.com/maps/search/?api=1&query=47.191351%2C27.832085';
let pass=0,fail=0;const T=(n,ok,extra='')=>{ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+n+(extra?'  — '+extra:''))};
async function ctxNew(b,opts={}){const c=await b.newContext({viewport:{width:390,height:844},...opts});
 await c.route('https://alexnatcons.md/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<title>HOME</title><h1 id=home>home</h1>'}));
 await c.route('https://www.google.com/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<title>MAPS</title>'}));return c}
const go=async(p,u)=>{try{await p.evaluate(()=>sessionStorage.clear())}catch(e){}return p.goto(u)};   // simulează un tab nou (o scanare)
const frameShown=p=>p.evaluate(()=>!!document.getElementById('frame')&&document.getElementById('frame').getBoundingClientRect().width>0);
(async()=>{const b=await chromium.launch();
// ===== 1. limita de 10 deschideri pe telefon
const count=p=>p.evaluate(()=>parseInt(localStorage.getItem('alx_qr_count'),10)||0);
{const c=await ctxNew(b);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(BASE+'?reset=1');T('1a. ?reset=1 afișează pagina și nu se numără ca scanare',await frameShown(p)&&(await count(p))===0);
 let allShown=true,counts=[];
 for(let i=1;i<=10;i++){await go(p,BASE+Q);const ok=await frameShown(p);const n=await count(p);counts.push(n);if(!ok||n!==i)allShown=false}
 T('1b. scanările 1–10 afișează pagina (contor 1…10)',allShown,counts.join(','));
 const ck=(await c.cookies()).find(k=>k.name==='alx_qr_count');
 T('1c. cookie alx_qr_count=10, path=/qr/, ~365 zile',!!ck&&ck.value==='10'&&ck.path==='/qr/'&&Math.round((ck.expires-Date.now()/1000)/86400)>=364,ck?`val=${ck.value} path=${ck.path}`:'lipsă');
 const t0=Date.now();await go(p,BASE+Q).catch(()=>{});await p.waitForURL('https://alexnatcons.md/').catch(()=>{});
 T('1d. scanarea a 11-a → redirecționare imediată la https://alexnatcons.md/',p.url()==='https://alexnatcons.md/'&&!(await p.evaluate(()=>!!document.getElementById('frame'))),`${Date.now()-t0} ms`);
 await go(p,BASE);await p.waitForURL('https://alexnatcons.md/').catch(()=>{});T('1e. a 12-a (și fără parametri utm) → tot site-ul',p.url()==='https://alexnatcons.md/');
 await go(p,BASE+'?reset=1');T('1f. ?reset=1 → pagina se afișează din nou, contor 0',await frameShown(p)&&(await count(p))===0&&!(await c.cookies()).some(k=>k.name==='alx_qr_count'));
 await go(p,BASE+Q);T('1g. după reset, scanările merg din nou (contor 1)',await frameShown(p)&&(await count(p))===1);
 T('1h. fără erori JS',errs.length===0,errs.join('|'));await c.close()}
// 1i/1j: doar cookie sau doar localStorage păstrează contorul (se ia valoarea mai mare)
{const c=await ctxNew(b);const p=await c.newPage();await go(p,BASE+'?reset=1');for(let i=0;i<7;i++)await go(p,BASE);
 await p.evaluate(()=>localStorage.clear());await go(p,BASE);T('1i. localStorage șters, cookie rămâne → contorul continuă (8)',await frameShown(p)&&(await count(p))===8);
 await c.clearCookies();await go(p,BASE);T('1j. cookie șters, localStorage rămâne → contorul continuă (9)',(await count(p))===9&&await frameShown(p));
 await go(p,BASE);await go(p,BASE).catch(()=>{});await p.waitForURL('https://alexnatcons.md/').catch(()=>{});T('1k. după a 10-a, următoarea duce la site',p.url()==='https://alexnatcons.md/');await c.close()}
// 1l. butonul site și textul „alexnatcons.md” duc la prima pagină și NU blochează pagina
{const c=await ctxNew(b);const p=await c.newPage();await go(p,BASE+'?reset=1');
 await p.click('.hs-site');await p.waitForURL('https://alexnatcons.md/');T('1l. „Vizitează site-ul” → https://alexnatcons.md/',p.url()==='https://alexnatcons.md/');
 await go(p,BASE);T('1m. după click pe site, /qr/ se poate deschide din nou (nu se blochează)',await frameShown(p)&&(await count(p))===1);
 await p.click('.hs-url');await p.waitForURL('https://alexnatcons.md/');T('1n. textul „alexnatcons.md” duce la site',p.url()==='https://alexnatcons.md/');
 await p.goBack();T('1o. „Înapoi” revine la pagina /qr/',p.url().includes('/qr/'),p.url());await c.close()}
// 1p–1r: reîncărcarea nu se numără; marcajul vechi e ignorat
{const c=await ctxNew(b);const p=await c.newPage();await p.goto(BASE+'?reset=1');await p.goto(BASE+Q);
 T('1p. prima deschidere: contor 1',(await count(p))===1);await p.reload();await p.reload();T('1q. reîncărcările în același tab NU se numără (rămâne 1)',(await count(p))===1&&await frameShown(p));
 const p2=await c.newPage();await p2.goto(BASE+Q);T('1r. un tab nou (altă scanare) se numără (2)',(await count(p2))===2);
 await p2.evaluate(()=>{localStorage.setItem('alx_qr_used','1');document.cookie='alx_qr_used=1; path=/qr/'});const p3=await c.newPage();await p3.goto(BASE+Q);
 T('1s. marcajul vechi alx_qr_used (din prima versiune) nu mai blochează pagina, e șters',await frameShown(p3)&&await p3.evaluate(()=>localStorage.getItem('alx_qr_used')===null)&&(await count(p3))===3);await c.close()}
// ===== 2. telefon: NU pune marcajul, fereastră de jos
{const c=await ctxNew(b);const p=await c.newPage();await p.goto(BASE+'?reset=1');
 const tel=await p.getAttribute('.hs-phone','href');T('2a. hotspot telefon: href exact tel:+37360621387 (fără spații)',tel==='tel:+37360621387',tel);
 await p.click('.hs-phone');await p.waitForTimeout(500);
 T('2b. click telefon deschide fereastra (nu navighează)',await p.evaluate(()=>document.getElementById('sheet-wrap').classList.contains('open'))&&p.url().includes('/qr/'));
 const sh=await p.evaluate(()=>({t:document.getElementById('sheet-title').textContent,n:document.querySelector('.num').textContent,call:document.querySelector('.btn-call').getAttribute('href'),callTxt:document.querySelector('.btn-call').textContent.trim(),saveTxt:document.getElementById('save-link').textContent.trim(),dl:document.getElementById('save-link').getAttribute('download')}));
 T('2c. titlu „Alexnatconstruct”, număr „+373 60 621 387”',sh.t==='Alexnatconstruct'&&sh.n==='+373 60 621 387',JSON.stringify([sh.t,sh.n]));
 T('2d. „📞 Sună acum” → tel:+37360621387; „👤 Salvează în contacte”',sh.call==='tel:+37360621387'&&sh.callTxt==='📞 Sună acum'&&sh.saveTxt==='👤 Salvează în contacte',JSON.stringify(sh));
 const box=await p.locator('.btn-call').boundingBox();T('2e. butoane mari (≥44px înălțime)',box.height>=44,box.height+'px');
 await p.keyboard.press('Escape');await p.waitForTimeout(500);T('2f. Esc închide',await p.evaluate(()=>!document.getElementById('sheet-wrap').classList.contains('open')&&document.getElementById('sheet-wrap').hidden));
 await p.click('.hs-phone');await p.waitForTimeout(400);await p.click('.scrim',{position:{x:40,y:80}});await p.waitForTimeout(500);T('2g. click în afara ferestrei închide',await p.evaluate(()=>document.getElementById('sheet-wrap').hidden));
 await p.click('.hs-phone');await p.waitForTimeout(400);await p.click('.btn-close');await p.waitForTimeout(500);T('2h. butonul „Închide” închide',await p.evaluate(()=>document.getElementById('sheet-wrap').hidden));
 await p.goto(BASE);T('2i. după telefon, pagina se poate deschide din nou',await frameShown(p));await c.close()}
// ===== 3. omul de zăpadă → Google Maps
{const c=await ctxNew(b);const p=await c.newPage();await p.goto(BASE+'?reset=1');
 const hrefs=await p.evaluate(()=>[...document.querySelectorAll('.hs-snow,.bubble')].map(a=>a.getAttribute('href')));
 T('3a. link Maps cu coordonatele corecte (47.191351, 27.832085)',hrefs.every(h=>h===MAPS),hrefs[0]);
 // click pe cap, pe vestă, pe sania de zăpadă = „orice parte” a omului de zăpadă
 let okAll=true;for(const [fx,fy] of [[.5,.12],[.5,.5],[.75,.85],[.2,.5]]){await p.goto(BASE+'?reset=1');const r=await p.locator('.hs-snow').boundingBox();
  await Promise.all([p.waitForURL(u=>u.href.startsWith('https://www.google.com/maps')),p.mouse.click(r.x+r.width*fx,r.y+r.height*fy)]).catch(()=>{okAll=false});}
 T('3b. apăsare pe orice parte (cap, burtă, lopată, braț) deschide harta, în același tab',okAll&&p.url().startsWith('https://www.google.com/maps/search/'),p.url());
 await p.goto(BASE);T('3c. după hartă, pagina se poate deschide din nou',await frameShown(p));
 await p.goto(BASE+'?reset=1');await Promise.all([p.waitForURL(u=>u.href.startsWith('https://www.google.com/maps')),p.click('.bubble')]);T('3d. balonul „Vezi pe hartă” deschide și el harta',true);await c.close()}
// ===== 4. vCard
{const c=await ctxNew(b,{acceptDownloads:true});const p=await c.newPage();await p.goto(BASE+'?reset=1');await p.waitForTimeout(600);
 const raw=await p.evaluate(async()=>{const r=await fetch('/qr/alexnatconstruct.vcf');return {s:r.status,ct:r.headers.get('content-type'),t:await r.text()}});
 T('4a. /qr/alexnatconstruct.vcf răspunde 200',raw.s===200,'Content-Type local: '+raw.ct);
 const need=['BEGIN:VCARD','VERSION:3.0','N:;Alexnatconstruct;;;','FN:Alexnatconstruct','ORG:ALEXNATCONS SRL','TEL;TYPE=CELL,VOICE:+37360621387','URL:https://alexnatcons.md/','ADR;TYPE=WORK:;;str. Burebista 20;Ungheni;;MD-3602;Moldova','GEO:47.191351;27.832085','END:VCARD'];
 T('4b. conținut vCard 3.0 corect (toate câmpurile cerute)',need.every(l=>raw.t.split('\r\n').includes(l)),need.filter(l=>!raw.t.split('\r\n').includes(l)).join(','));
 T('4c. linii CRLF, UTF-8, PHOTO < 30 KB, fișier total < 30 KB',!/[^\r]\n/.test(raw.t)&&raw.t.includes('PHOTO;ENCODING=b;TYPE=JPEG:')&&raw.t.length<30000,raw.t.length+' B');
 const href=await p.getAttribute('#save-link','href');T('4d. linkul „Salvează” a primit o copie cu tip corect (Blob)',href.startsWith('blob:'));
 const bt=await p.evaluate(async()=>{const r=await fetch(document.getElementById('save-link').href);const b=await r.blob();return b.type});
 T('4e. tipul copiei = text/vcard; charset=utf-8',bt==='text/vcard;charset=utf-8',bt);
 await p.click('.hs-phone');await p.waitForTimeout(400);const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#save-link')]);
 const txt=require('fs').readFileSync(await dl.path(),'utf8');T('4f. click „Salvează în contacte” descarcă alexnatconstruct.vcf',dl.suggestedFilename()==='alexnatconstruct.vcf'&&txt.startsWith('BEGIN:VCARD'),dl.suggestedFilename());
 await p.goto(BASE);T('4g. după salvarea contactului, pagina se poate deschide din nou',await frameShown(p));await c.close()}
// ===== 5. stocare blocată (mod privat) + fără JS
{const c=await ctxNew(b);await c.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});Object.defineProperty(document,'cookie',{get(){throw new Error('blocked')},set(){throw new Error('blocked')}})});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(BASE+Q);T('5a. stocare blocată: pagina se afișează normal',await frameShown(p)&&errs.length===0,errs.join('|'));
 await p.click('.hs-site');await p.waitForURL('https://alexnatcons.md/');T('5b. stocare blocată: butonul site duce la prima pagină, fără erori',p.url()==='https://alexnatcons.md/'&&errs.length===0,errs.join('|'));await c.close()}
{const c=await ctxNew(b,{javaScriptEnabled:false});const p=await c.newPage();await p.goto(BASE+Q);const h=await p.evaluate(()=>[...document.querySelectorAll('.hs')].map(a=>a.getAttribute('href')));
 T('5c. fără JavaScript: telefon = link tel: simplu; site și hartă = linkuri normale',h[0]==='tel:+37360621387'&&h[1]==='https://alexnatcons.md/'&&h[2]===MAPS,JSON.stringify(h));await c.close()}
// ===== 6. animații + reduced motion
{const c=await ctxNew(b);const p=await c.newPage();await p.goto(BASE+'?reset=1');await p.waitForTimeout(300);
 const an=await p.evaluate(()=>({n:document.getAnimations().length,names:[...new Set(document.getAnimations().map(a=>a.animationName))].sort(),fade:getComputedStyle(document.querySelector('.art')).animationDuration,shimDelay:getComputedStyle(document.querySelector('.hs-site'),'::after').animationDelay,bubDelay:getComputedStyle(document.querySelector('.bubble')).animationDelay,bub0:+getComputedStyle(document.querySelector('.bubble')).opacity}));
 T('6a. animații active: fade, ring, shimmer, pin, bubbleIn',['fadeIn','ring','shimmer','pin','bubbleIn'].every(x=>an.names.includes(x)),an.names.join(','));
 T('6b. fade 0,4 s; shimmer după 1 s; balon după 1,5 s',an.fade==='0.4s'&&an.shimDelay==='1s'&&an.bubDelay==='1.5s'&&an.bub0<0.05,JSON.stringify([an.fade,an.shimDelay,an.bubDelay,an.bub0]));
 await p.waitForTimeout(2200);T('6c. balonul „Vezi pe hartă” e vizibil după ~2 s',await p.evaluate(()=>+getComputedStyle(document.querySelector('.bubble')).opacity)>0.95);
 const props=await p.evaluate(()=>{const s=new Set();for(const a of document.getAnimations()){for(const k of a.effect.getKeyframes())for(const key of Object.keys(k))if(!['offset','easing','composite','computedOffset'].includes(key))s.add(key)}return [...s].sort()});
 T('6d. animațiile folosesc doar transform și opacity',props.every(x=>['transform','opacity'].includes(x)),props.join(','));await c.close()}
{const c=await ctxNew(b,{reducedMotion:'reduce'});const p=await c.newPage();await p.goto(BASE+'?reset=1');await p.waitForTimeout(300);
 const n=await p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getComputedTiming().iterations===Infinity).length);
 T('6e. prefers-reduced-motion: fără pulsuri / shimmer (0 animații repetate)',n===0,n+' animații');await c.close()}
// ===== 7. meta + dimensiuni
{const c=await ctxNew(b);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await p.goto(BASE+'?reset=1');
 const m=await p.evaluate(()=>({robots:document.querySelector('meta[name=robots]').content,vp:document.querySelector('meta[name=viewport]').content,title:document.title,icon:document.querySelector('link[rel=icon]').getAttribute('href'),menu:!!document.querySelector('nav,header'),ext:[...document.querySelectorAll('script[src],link[href],img[src]')].map(e=>e.src||e.href).filter(u=>/^https?:/.test(u)&&!u.startsWith(location.origin))}));
 T('7a. noindex + viewport-fit=cover + titlu + favicon site',m.robots==='noindex'&&m.vp==='width=device-width, initial-scale=1, viewport-fit=cover'&&!!m.title&&m.icon==='/assets/favicon-512.png',JSON.stringify([m.robots,m.vp,m.title]));
 T('7b. fără meniu și fără resurse externe',!m.menu&&m.ext.length===0,m.ext.join(','));T('7c. fără erori în consolă',errs.length===0,errs.join('|'));
 const kb=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>[r.name.split('/').pop(),Math.round(r.transferSize/1024)]));console.log('     resurse (KB):',JSON.stringify(kb));await c.close()}
// ===== 8. fit: peisaj mic, desktop mare
for(const [w,h] of [[740,360],[1920,1080],[320,568],[430,932]]){const c=await ctxNew(b,{viewport:{width:w,height:h}});const p=await c.newPage();await p.goto(BASE+'?reset=1');const f=await p.evaluate(()=>{const r=document.getElementById('frame').getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}});
 T(`8. ${w}x${h}: imaginea întreagă în ecran, raport păstrat`,f.l>=-0.5&&f.t>=-0.5&&f.r<=w+0.5&&f.b<=h+0.5&&Math.abs(f.w/f.h-941/1671)<0.002,`${Math.round(f.w)}x${Math.round(f.h)}`);await c.close()}
console.log(`\nREZULTAT: ${pass} trecute, ${fail} eșuate`);await b.close();process.exit(fail?1:0)})()
