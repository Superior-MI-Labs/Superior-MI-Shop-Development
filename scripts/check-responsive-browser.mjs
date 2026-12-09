// Chromium DevTools touch emulation; no external dependencies.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const chrome=process.argv[2],base='http://127.0.0.1:8765';
const dir=await mkdtemp(join(tmpdir(),'substrate-responsive-'));
const proc=spawn(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws;const fixture=new URL('../shop/.inspection-qualification.html',import.meta.url);
try{
 let port;for(let i=0;i<100;i++){try{port=(await readFile(join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await sleep(100)}}assert.ok(port,'Chrome DevTools port');
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json(),tab=targets.find(t=>t.type==='page');assert.ok(tab);
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
 let id=0;const pending=new Map();ws.addEventListener('message',e=>{const r=JSON.parse(e.data);const p=pending.get(r.id);if(p){pending.delete(r.id);clearTimeout(p.timer);r.error?p.reject(Error(JSON.stringify(r.error))):p.resolve(r.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>{pending.delete(n);reject(Error('Timeout '+method))},15000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 async function wait(expression){for(let i=0;i<120;i++){try{if(await evaluate(expression))return}catch{}await sleep(100)}throw Error('Not ready: '+expression)}
 async function viewport(width,height){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})}
 async function open(path){await call('Page.navigate',{url:base+path});await wait("document.readyState==='complete'&&document.body?.dataset.rendered==='true'")}
 await viewport(390,844);await open('/shop/?collection=tabletop-gaming');
 await wait("document.body.dataset.chamber==='tabletop-gaming'");
 const count="Array.from(document.querySelectorAll('.exhibit-stage')).filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0).length";
 assert.equal(await evaluate('document.body.dataset.shopLayout'),'portrait');assert.equal(await evaluate(count),1);
 const separated="(()=>{const a=document.querySelector('#shop-compact-bar').getBoundingClientRect(),b=document.querySelector('#chamber').getBoundingClientRect(),c=document.querySelector('#journey-rail').getBoundingClientRect();return a.bottom<=b.top+1&&b.right<=c.left+1&&b.bottom<=innerHeight+1})()";
 assert.ok(await evaluate(separated),'portrait header, exhibition and transport do not overlap');
 assert.ok(await evaluate("document.documentElement.scrollHeight<=innerHeight+1"),'touch viewport is not a tall document');
 await evaluate("document.querySelector('#shop-menu-toggle').click()");assert.equal(await evaluate("document.body.dataset.shopMenu"),'true');assert.ok(await evaluate("document.querySelector('#collection-rail').getBoundingClientRect().height>0"));
 await evaluate("document.querySelector('#shop-menu-toggle').click()");assert.equal(await evaluate("document.body.dataset.shopMenu"),'false');
 assert.equal(await evaluate("document.querySelectorAll('.journey-dot').length"),6);assert.ok(await evaluate("document.querySelector('#journey-rail').getBoundingClientRect().height>100"));
 await evaluate("document.querySelector('.journey-dot[data-destination=apparel]').click()");await wait("document.body.dataset.chamber==='apparel'");await evaluate("document.querySelector('.journey-dot[data-destination=tabletop-gaming]').click()");await wait("document.body.dataset.chamber==='tabletop-gaming'");
 const beforeSwipe=await evaluate("Number(document.querySelector('#vertical-seek').value)");const pt=await evaluate("(()=>{const r=document.querySelector('.chamber-heading').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()");
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pt,id:1}]});await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pt.x,y:pt.y-100,id:1}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait("Number(document.querySelector('#vertical-seek').value)>"+beforeSwipe);
 await evaluate("document.querySelector('.journey-dot[data-destination=tabletop-gaming]').click()");await wait("document.body.dataset.chamber==='tabletop-gaming'");
 await sleep(480);
 const galleryPt=await evaluate("(()=>{const r=document.querySelector('.exhibit-surfaces').getBoundingClientRect();return {x:Math.round(r.left+r.width*.76),y:Math.round(r.top+r.height*.4),width:r.width}})()");
 const half=Math.round(galleryPt.width*.58);
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:galleryPt.x,y:galleryPt.y,id:1}]});
 await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:galleryPt.x-half,y:galleryPt.y,id:1}]});
 await wait("Number(document.querySelector('.exhibit-surfaces').dataset.position)>.15&&Number(document.querySelector('.exhibit-surfaces').dataset.position)<1");
 assert.ok(await evaluate("document.querySelectorAll('.exhibit-slot[data-slide-visible=true]').length===2"),'both surfaces appear during drag');
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await wait("document.querySelectorAll('.exhibit-slot')[1].dataset.pageVisible==='true'&&document.querySelector('.exhibit-surfaces').dataset.sliding==='false'");
 assert.equal(await evaluate("Number(document.querySelector('.exhibit-surfaces').dataset.position)"),1);

 await viewport(820,360);await wait("document.body.dataset.shopLayout==='compact-landscape'");assert.equal(await evaluate(count),1);assert.ok(await evaluate(separated),'landscape zones do not overlap');
 await viewport(740,270);await wait("innerHeight===270&&document.body.dataset.shopLayout==='compact-landscape'");assert.ok(await evaluate(separated),'short browser landscape zones do not overlap');assert.ok(await evaluate("document.body.dataset.chamber==='tabletop-gaming'"),'rotation preserves chamber');
 await viewport(768,1024);await wait("document.body.dataset.shopLayout==='tablet'");await evaluate("document.querySelector('#exhibit-prev').click()");assert.equal(await evaluate(count),2);
 await viewport(390,844);await open('/art/?movement=6');
 const touch=(type,touchPoints)=>call('Input.dispatchTouchEvent',{type,touchPoints});
 await touch('touchStart',[{x:140,y:270,id:1}]);await touch('touchMove',[{x:210,y:270,id:1}]);await touch('touchEnd',[]);
 await wait("document.body.dataset.explore==='true'");
 await touch('touchStart',[{x:130,y:280,id:1}]);await touch('touchStart',[{x:130,y:280,id:1},{x:230,y:280,id:2}]);await touch('touchMove',[{x:90,y:280,id:1},{x:270,y:280,id:2}]);await touch('touchEnd',[]);
 assert.ok(await evaluate("Number(document.querySelector('#local-depth').value)>0"),'pinch magnifies');
 await evaluate("document.querySelector('#touch-return').click()");await wait("document.body.dataset.explore==='false'");
 console.log('Portrait, compact landscape, tablet, touch orbit, pinch and return passed');
 // Fixture exists only for this browser test and is removed before deployment.
 const markup=await readFile(new URL('../shop/index.html',import.meta.url),'utf8');
 await writeFile(fixture,markup.replace('</body>','<div id="substrate-catalog" hidden><div data-catalog-collection="tabletop-gaming" data-catalog-state="ready"><span data-product-id="qualification-only" data-product-title="Qualification item" data-product-url="/products/qualification-only" data-product-available="true" data-product-price="$12.00"></span></div></div></body>'));
 await open('/shop/.inspection-qualification.html?collection=tabletop-gaming');
 await wait("document.body.dataset.chamber==='tabletop-gaming'&&document.querySelector('#chamber').dataset.catalogStatus==='ready'");
 await evaluate("document.querySelector('.exhibit-inspect').click()");
 await wait("document.querySelector('#product-inspector').open&&document.body.dataset.inspecting==='true'");
 assert.equal(await evaluate("document.querySelector('#inspect-title').textContent"),'Qualification item');
 assert.equal(await evaluate("document.querySelector('#inspect-link').getAttribute('href')"),'https://eduvhf-zd.myshopify.com/products/qualification-only');
 assert.ok(await evaluate("document.querySelector('#inspection-stage').getBoundingClientRect().height>100"));
 await viewport(820,360);await wait("document.body.dataset.shopLayout==='compact-landscape'");
 assert.ok(await evaluate("document.querySelector('#product-inspector').open"));
 await evaluate("document.querySelector('#product-inspector').close()");
 await wait("document.body.dataset.inspecting==='false'");
 assert.ok(await evaluate("document.querySelector('#product-inspector').open===false"));
 console.log('Catalog fixture inspection, landscape adaptation and return passed');
}finally{await rm(fixture,{force:true});ws?.close();proc.kill();await sleep(300);await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100}).catch(()=>{})}
