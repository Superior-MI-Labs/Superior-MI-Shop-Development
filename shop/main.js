import {mountSubstrate} from '../art/engine.js';
import {acts} from '../art/score.js';
import {chamberAt,byHandle,displayPresentation,shopOrigin,connectedChambers,surfaceFocus,surfaceAnchors,inspectionProfile} from './chambers.js';
import {readCatalog,collectionState} from './catalog.js';
import {mountExhibition} from './exhibition.js';
import {layoutFor,pageFor} from './responsive.js';
const panel=document.querySelector('#chamber'),title=document.querySelector('#chamber-title'),desc=document.querySelector('#chamber-desc'),link=document.querySelector('#collection-link'),rail=document.querySelector('#collection-rail'),fallback=document.querySelector('#shop-fallback');
const stages=[...panel.querySelectorAll('.exhibit-stage')],controls=document.querySelector('#shop-controls'),menuToggle=document.querySelector('#shop-menu-toggle'),menu=document.querySelector('#shop-menu');
function setMenu(open){document.body.dataset.shopMenu=String(open);menuToggle.setAttribute('aria-expanded',String(open));menuToggle.textContent=open?'Close':'Browse'}
setMenu(false);menuToggle.addEventListener('click',()=>setMenu(document.body.dataset.shopMenu!=='true'));document.querySelector('#shop-hide-ui').addEventListener('click',()=>{setMenu(false);document.querySelector('#hide').click()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.dataset.shopMenu==='true'){e.preventDefault();setMenu(false);menuToggle.focus({preventScroll:true})}});
const nativeHost=document.body.dataset.nativeStore==='true',catalogOrigin=nativeHost?location.origin:shopOrigin;
const catalog=readCatalog(document.querySelector('#substrate-catalog'),catalogOrigin),exhibition=mountExhibition(panel,document.querySelector('#product-inspector'),()=>{document.body.dataset.inspecting=String(!!exhibition.selected);engine?.invalidate()});
const gallery=panel.querySelector('.exhibit-surfaces'),slots=[...gallery.querySelectorAll('.exhibit-slot')],pager=panel.querySelector('#exhibit-pager'),pageLabel=pager.querySelector('output'),prev=pager.querySelector('#exhibit-prev'),nextPage=pager.querySelector('#exhibit-next');let page=0,capacity=3,swipe=null,suppressClick=0;
const paths=panel.querySelector('#chamber-paths'),travelHUD=document.querySelector('#collection-traversal'),travelLabel=document.querySelector('#traversal-label'),travelStep=document.querySelector('#traversal-step');let active=null,engine=null,visible=false,rects=[],layoutDirty=true,hoverSlot=-1,focusSlot=-1,pendingDestination=null;
function updateLayout(reset=false){
 const layout=layoutFor(innerWidth,innerHeight),oldFirst=page*capacity;capacity=layout.capacity;
 const count=Number(panel.dataset.displayCount)||0,info=pageFor(count,capacity,reset?0:Math.floor(oldFirst/capacity));page=info.page;
 document.body.dataset.shopLayout=layout.name;document.body.dataset.shopCompact=String(layout.name==='portrait'||layout.name==='compact-landscape');panel.dataset.capacity=String(capacity);
 slots.forEach((slot,i)=>{slot.dataset.pageVisible=String(i>=info.first&&i<info.last)});
 pager.hidden=info.pages<=1;prev.disabled=page===0;nextPage.disabled=page===info.pages-1;pageLabel.value=count?String(info.first+1)+(info.last>info.first+1?'–'+info.last:'')+' / '+count:'';
 layoutDirty=true;
}
function changePage(delta){const count=Number(panel.dataset.displayCount)||0,info=pageFor(count,capacity,page+delta);if(info.page===page)return;page=info.page;hoverSlot=focusSlot=-1;updateLayout();engine?.invalidate()}
prev.addEventListener('click',()=>changePage(-1));nextPage.addEventListener('click',()=>changePage(1));
gallery.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')swipe={id:e.pointerId,x:e.clientX,y:e.clientY}});
gallery.addEventListener('pointerup',e=>{if(swipe?.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.3){suppressClick=performance.now()+450;changePage(dx<0?1:-1)}});
gallery.addEventListener('pointercancel',()=>{swipe=null});
gallery.addEventListener('click',e=>{if(performance.now()<suppressClick){e.preventDefault();e.stopImmediatePropagation()}},true);
function updatePaths(handle){paths.replaceChildren();for(const {chamber,path} of connectedChambers(handle)){const a=document.createElement('a');a.dataset.destination=chamber.handle;a.href=rail.querySelector('[data-collection="'+chamber.handle+'"]')?.href??chamber.url;a.textContent=chamber.name;a.title=path.map(p=>p.label).join(' → ');const span=document.createElement('span');span.textContent=path.length===1?'Direct connection':'Via '+path.length+' field folds';a.append(span);paths.append(a)}paths.hidden=!paths.children.length}
function navigateCollection(c,path=null){if(!c||!engine)return;setMenu(false);document.body.classList.remove('shop-expanded');controls.setAttribute('aria-expanded','false');controls.textContent='Art controls';exhibition.close();const url=new URL(location.href);url.searchParams.set('collection',c.handle);if(path&&engine.traverse(path.map(p=>p.domain))){if(engine.getState().traversal){pendingDestination=c.handle;return}}pendingDestination=null;if(url.href!==location.href)history.pushState({collection:c.handle},'',url);engine.navigate(c.progress)}
function render(state){
 const trip=state.traversal;travelHUD.hidden=!trip;if(trip){travelLabel.textContent=acts[trip.domain][0];travelStep.textContent='FIELD FOLD '+trip.step+' / '+trip.total;document.body.dataset.traversal='active'}else{document.body.dataset.traversal='idle';if(pendingDestination){const dest=byHandle(pendingDestination);if(dest&&!state.exploring&&Math.abs(state.progress-dest.progress)<.002){const url=new URL(location.href);url.searchParams.set('collection',dest.handle);if(url.href!==location.href)history.pushState({collection:dest.handle},'',url)}pendingDestination=null}}
 const result=chamberAt(state.progress,state.exploring),c=result?.chamber??null,arrivalFactor=Number.isFinite(state.arrival)?state.arrival:1,next=!!c&&result.settle*arrivalFactor>.12;
 if((c?.handle??null)!==active){active=c?.handle??null;hoverSlot=focusSlot=-1;exhibition.render(collectionState(catalog,active));updateLayout(true);updatePaths(active);title.textContent=c?.title??'';desc.textContent=c?.description??'';if(c){link.href=rail.querySelector('[data-collection="'+c.handle+'"]')?.href??c.url;link.textContent='Browse '+c.name;panel.style.setProperty('--chamber-accent','rgb('+c.tint.map(v=>Math.round(v*255)).join(' ')+')')}for(const a of rail.querySelectorAll('[data-collection]')){if(a.dataset.collection===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}layoutDirty=true}
 if(next!==visible){visible=next;panel.hidden=!next;if(!next)exhibition.close();layoutDirty=true}
 const arrival=(result?.settle??0)*arrivalFactor;panel.style.setProperty('--arrival',String(arrival));
 // At a partially formed destination, links must not be invisible focus targets.
 panel.inert=arrival<.38;if(panel.inert)exhibition.close();
 document.body.dataset.chamber=arrival>.38&&next?active:'';
 fallback.hidden=state.renderer!=='static';document.body.dataset.nativeEnhanced=String(nativeHost&&state.renderer==='webgl2');
 if(layoutDirty){const bounds=panel.getBoundingClientRect();rects=next?stages.map(el=>{const r=el.getBoundingClientRect();return r.bottom<=bounds.top||r.top>=bounds.bottom||r.right<=bounds.left||r.left>=bounds.right?null:r}):[];layoutDirty=false}
 const appearance=displayPresentation(state,rects,innerWidth,innerHeight);const inspected=exhibition.selected;if(inspected&&c){const measured=[exhibition.stage.getBoundingClientRect()],profile=inspectionProfile(inspected,c.style,c.tint);return {...appearance,settle:1,style:profile.style,tint:profile.tint,anchors:surfaceAnchors(measured,innerWidth,innerHeight),focus:surfaceFocus(measured,0,innerWidth,innerHeight),inspection:1,seed:profile.seed}}const selected=focusSlot>=0?focusSlot:hoverSlot;return {...appearance,settle:appearance.settle*arrivalFactor,focus:surfaceFocus(rects,selected,innerWidth,innerHeight)};
}
window.addEventListener('resize',()=>{updateLayout();engine?.invalidate()});
panel.addEventListener('scroll',()=>{layoutDirty=true;engine?.invalidate()},{passive:true});document.querySelector('#product-inspector').addEventListener('scroll',()=>engine?.invalidate(),{passive:true});
document.body.dataset.inspecting='false';updateLayout();
stages.forEach((stage,i)=>{stage.addEventListener('pointerenter',()=>{hoverSlot=i;engine?.invalidate()});stage.addEventListener('pointerleave',()=>{if(hoverSlot===i)hoverSlot=-1;engine?.invalidate()});stage.addEventListener('focusin',()=>{focusSlot=i;engine?.invalidate()});stage.addEventListener('focusout',()=>{if(focusSlot===i)focusSlot=-1;engine?.invalidate()})});
// Opening an inspection stops the authored journey at the chamber anchor. Native
// dialog isolates the catalog controls from art gestures and preserves keyboard focus.
panel.addEventListener('click',e=>{if(e.target.closest('.exhibit-inspect')&&active&&engine)engine.navigate(byHandle(active).progress)});
if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>{layoutDirty=true;engine?.invalidate()});observer.observe(panel);observer.observe(exhibition.stage);for(const stage of stages)observer.observe(stage)}
controls.addEventListener('click',()=>{setMenu(false);const open=document.body.classList.toggle('shop-expanded');controls.setAttribute('aria-expanded',String(open));controls.textContent=open?'Hide art controls':'Art controls';layoutDirty=true;engine?.invalidate()});
try{engine=mountSubstrate({present:render,onState:state=>{if(state.renderer==='static')render(state)}});document.body.dataset.shopPreview='ready';const requested=byHandle(new URLSearchParams(location.search).get('collection'));if(requested)engine.navigate(requested.progress);
 rail.addEventListener('click',e=>{const a=e.target.closest('[data-collection]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||engine.getState().renderer==='static')return;const c=byHandle(a.dataset.collection);if(!c)return;e.preventDefault();navigateCollection(c)});
 paths.addEventListener('click',e=>{const a=e.target.closest('[data-destination]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||engine.getState().renderer==='static')return;const c=byHandle(a.dataset.destination);if(c){e.preventDefault();const edge=connectedChambers(active).find(e=>e.chamber.handle===c.handle);navigateCollection(c,edge?.path)}});
 travelHUD.querySelector('#skip-traversal').addEventListener('click',()=>{engine.skipTraversal();engine.invalidate()});
 travelHUD.querySelector('#cancel-traversal').addEventListener('click',()=>{const previous=chamberAt(engine.getState().progress,false)?.chamber;if(engine.cancelTraversal()){const url=new URL(location.href);if(previous)url.searchParams.set('collection',previous.handle);else url.searchParams.delete('collection');history.replaceState(null,'',url)}});
 window.addEventListener('popstate',()=>{pendingDestination=null;const c=byHandle(new URLSearchParams(location.search).get('collection'));engine.navigate(c?.progress??0)});
}catch(error){console.warn(error);fallback.hidden=false;document.body.dataset.shopPreview='fallback'}
