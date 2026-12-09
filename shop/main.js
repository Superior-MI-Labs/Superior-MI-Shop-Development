import {mountSubstrate} from '../art/engine.js';
import {acts} from '../art/score.js';
import {chamberAt,byHandle,displayPresentation,shopOrigin,connectedChambers,surfaceFocus,surfaceAnchors,inspectionProfile} from './chambers.js';
import {readCatalog,collectionState} from './catalog.js';
import {mountExhibition} from './exhibition.js';
import {layoutFor,pageFor} from './responsive.js';
import {journeyDelta} from '../art/touch.js';
import {dragPosition,releasePage,settlePosition,visibleSurface,clipSurface} from './gallery-motion.js';
const panel=document.querySelector('#chamber'),title=document.querySelector('#chamber-title'),desc=document.querySelector('#chamber-desc'),link=document.querySelector('#collection-link'),rail=document.querySelector('#collection-rail'),fallback=document.querySelector('#shop-fallback');
const stages=[...panel.querySelectorAll('.exhibit-stage')],controls=document.querySelector('#shop-controls'),menuToggle=document.querySelector('#shop-menu-toggle'),menu=document.querySelector('#shop-menu');
function setMenu(open){document.body.dataset.shopMenu=String(open);menuToggle.setAttribute('aria-expanded',String(open));menuToggle.textContent=open?'Close':'Browse'}
setMenu(false);menuToggle.addEventListener('click',()=>setMenu(document.body.dataset.shopMenu!=='true'));document.querySelector('#shop-hide-ui').addEventListener('click',()=>{setMenu(false);document.querySelector('#hide').click()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.dataset.shopMenu==='true'){e.preventDefault();setMenu(false);menuToggle.focus({preventScroll:true})}});
const nativeHost=document.body.dataset.nativeStore==='true',catalogOrigin=nativeHost?location.origin:shopOrigin;
const catalog=readCatalog(document.querySelector('#substrate-catalog'),catalogOrigin),exhibition=mountExhibition(panel,document.querySelector('#product-inspector'),()=>{document.body.dataset.inspecting=String(!!exhibition.selected);engine?.invalidate()});
const journeyRail=document.querySelector('#journey-rail'),verticalSeek=document.querySelector('#vertical-seek'),readout=document.querySelector('#journey-readout'),miniPlay=document.querySelector('#mini-play'),miniFreeze=document.querySelector('#mini-freeze'),fullscreen=document.querySelector('#shop-fullscreen');
const gallery=panel.querySelector('.exhibit-surfaces'),slots=[...gallery.querySelectorAll('.exhibit-slot')],pager=panel.querySelector('#exhibit-pager'),pageLabel=pager.querySelector('output'),prev=pager.querySelector('#exhibit-prev'),nextPage=pager.querySelector('#exhibit-next');let page=0,capacity=3,swipe=null,suppressClick=0,position=0,slideFrame=0,sliding=false;
const reducedGallery=matchMedia('(prefers-reduced-motion: reduce)');
const paths=panel.querySelector('#chamber-paths'),travelHUD=document.querySelector('#collection-traversal'),travelLabel=document.querySelector('#traversal-label'),travelStep=document.querySelector('#traversal-step');let active=null,engine=null,visible=false,rects=[],layoutDirty=true,hoverSlot=-1,focusSlot=-1,pendingDestination=null;
function stopSlide(){if(slideFrame)cancelAnimationFrame(slideFrame);slideFrame=0;sliding=false}
function displayCount(){return Number(panel.dataset.displayCount)||0}
function paintSlide(){
 const count=displayCount(),single=capacity===1&&count>0;
 gallery.classList.toggle('continuous-gallery',single);gallery.dataset.sliding=String(single&&sliding);gallery.dataset.position=position.toFixed(4);
 const stride=Math.max(1,gallery.clientWidth);
 slots.forEach((slot,i)=>{
  if(single){const show=visibleSurface(i,position,count)&&(sliding||i===page);slot.dataset.slideVisible=String(show);slot.style.setProperty('--slide-x',((i-position)*stride)+'px');slot.inert=sliding||i!==page}
  else{delete slot.dataset.slideVisible;slot.style.removeProperty('--slide-x');slot.inert=slot.dataset.pageVisible!=='true'}
 });
 layoutDirty=true;engine?.invalidate();
}
function settleTo(next,immediate=false){
 stopSlide();const from=position;page=next;updatePager();hoverSlot=focusSlot=-1;
 if(immediate||reducedGallery.matches||Math.abs(from-next)<.001){position=next;paintSlide();return}
 sliding=true;const start=performance.now(),duration=Math.min(.44,.22+Math.abs(from-next)*.15);
 paintSlide();
 const tick=now=>{const elapsed=(now-start)/1000;position=settlePosition(from,next,elapsed,duration);if(elapsed>=duration){position=next;stopSlide();paintSlide();return}paintSlide();slideFrame=requestAnimationFrame(tick)};
 slideFrame=requestAnimationFrame(tick);
}
function updatePager(){
 const count=displayCount(),info=pageFor(count,capacity,page);page=info.page;
 slots.forEach((slot,i)=>{slot.dataset.pageVisible=String(i>=info.first&&i<info.last)});
 pager.hidden=info.pages<=1;prev.disabled=page===0;nextPage.disabled=page===info.pages-1;pageLabel.value=count?String(info.first+1)+(info.last>info.first+1?'–'+info.last:'')+' / '+count:'';
}
function updateLayout(reset=false){
 const layout=layoutFor(innerWidth,innerHeight),oldFirst=page*capacity;capacity=layout.capacity;
 const count=Number(panel.dataset.displayCount)||0,info=pageFor(count,capacity,reset?0:Math.floor(oldFirst/capacity));page=info.page;
 document.body.dataset.shopLayout=layout.name;document.body.dataset.shopCompact=String(layout.name==='portrait'||layout.name==='compact-landscape');panel.dataset.capacity=String(capacity);
 stopSlide();position=page;updatePager();paintSlide();
}
function changePage(delta){const info=pageFor(displayCount(),capacity,page+delta);if(info.page===page)return;if(capacity===1)settleTo(info.page);else{page=info.page;hoverSlot=focusSlot=-1;updateLayout();engine?.invalidate()}}
prev.addEventListener('click',()=>changePage(-1));nextPage.addEventListener('click',()=>changePage(1));
// Shared journey state, no second scroll position. Capture vertical travel
// across the entire chamber; horizontal motion is reserved for the gallery.
panel.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||document.body.dataset.shopCompact!=='true'||!engine||swipe)return;swipe={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,lastX:e.clientX,lastTime:performance.now(),velocity:0,origin:position,axis:null,gallery:!!e.target.closest('.exhibit-surfaces,.exhibit-slot')}});
window.addEventListener('pointermove',e=>{if(swipe?.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;if(!swipe.axis&&Math.hypot(dx,dy)>12){if(Math.abs(dy)>Math.abs(dx)*1.15)swipe.axis='journey';else if(swipe.gallery&&Math.abs(dx)>Math.abs(dy)*1.2){swipe.axis='gallery';if(capacity===1){stopSlide();swipe.origin=position;sliding=true;hoverSlot=focusSlot=-1}}else if(Math.hypot(dx,dy)>25)swipe.axis='other'}if(swipe.axis==='journey'){suppressClick=performance.now()+450;engine.travelBy(journeyDelta(e.clientY-swipe.lastY,innerHeight)*2.4)}if(swipe.axis==='gallery'&&capacity===1){
 const now=performance.now(),width=Math.max(1,gallery.clientWidth),dt=Math.max(8,now-swipe.lastTime);
 swipe.velocity=swipe.velocity*.38+(-(e.clientX-swipe.lastX)/width/(dt/1000))*.62;
 position=dragPosition(swipe.origin,dx,width,displayCount());paintSlide();suppressClick=now+450;
 swipe.lastX=e.clientX;swipe.lastTime=now;
 }if(swipe.axis)swipe.lastY=e.clientY},{passive:true});
window.addEventListener('pointerup',e=>{if(swipe?.id!==e.pointerId)return;const drag=swipe,dx=e.clientX-drag.x,axis=drag.axis;swipe=null;if(axis){suppressClick=performance.now()+450;if(axis==='gallery'){if(capacity===1){const velocity=performance.now()-drag.lastTime>100?0:drag.velocity;settleTo(releasePage(drag.origin,position,velocity,displayCount()))}else if(Math.abs(dx)>30)changePage(dx<0?1:-1)}}});
window.addEventListener('pointercancel',e=>{if(swipe?.id!==e.pointerId)return;const wasGallery=swipe.axis==='gallery';swipe=null;if(wasGallery&&capacity===1)settleTo(page)});
panel.addEventListener('click',e=>{if(performance.now()<suppressClick){e.preventDefault();e.stopImmediatePropagation()}},true);
verticalSeek.addEventListener('input',()=>engine?.navigate(Number(verticalSeek.value)/10000));
journeyRail.addEventListener('click',e=>{const dot=e.target.closest('.journey-dot');if(dot)navigateCollection(byHandle(dot.dataset.destination))});
miniPlay.addEventListener('click',()=>document.querySelector('#play').click());miniFreeze.addEventListener('click',()=>document.querySelector('#pause').click());
fullscreen.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error('unsupported')}catch{setMenu(true);document.querySelector('#shop-fullscreen-note').hidden=false}});
document.addEventListener('fullscreenchange',()=>{fullscreen.setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen');fullscreen.setAttribute('aria-pressed',String(!!document.fullscreenElement))});
function updateJourney(state){const p=Math.max(0,Math.min(1,state.target));verticalSeek.value=Math.round(p*10000);journeyRail.style.setProperty('--progress',p*100+'%');readout.value=Math.round(p*100)+'%';miniPlay.textContent=state.auto?'■':'▶';miniPlay.setAttribute('aria-pressed',String(state.auto));miniPlay.setAttribute('aria-label',state.auto?'Stop auto journey':'Auto journey');miniFreeze.textContent=state.frozen?'❄':'Ⅱ';miniFreeze.setAttribute('aria-pressed',String(state.frozen));miniFreeze.setAttribute('aria-label',state.frozen?'Resume motion':'Freeze motion');for(const d of journeyRail.querySelectorAll('.journey-dot')){const c=byHandle(d.dataset.destination);if(c&&Math.abs(state.progress-c.progress)<.025&&!state.exploring)d.setAttribute('aria-current','location');else d.removeAttribute('aria-current')}}
function updatePaths(handle){paths.replaceChildren();for(const {chamber,path} of connectedChambers(handle)){const a=document.createElement('a');a.dataset.destination=chamber.handle;a.href=rail.querySelector('[data-collection="'+chamber.handle+'"]')?.href??chamber.url;a.textContent=chamber.name;a.title=path.map(p=>p.label).join(' → ');const span=document.createElement('span');span.textContent=path.length===1?'Direct connection':'Via '+path.length+' field folds';a.append(span);paths.append(a)}paths.hidden=!paths.children.length}
function navigateCollection(c,path=null){if(!c||!engine)return;setMenu(false);document.body.classList.remove('shop-expanded');controls.setAttribute('aria-expanded','false');controls.textContent='Art controls';exhibition.close();const url=new URL(location.href);url.searchParams.set('collection',c.handle);if(path&&engine.traverse(path.map(p=>p.domain))){if(engine.getState().traversal){pendingDestination=c.handle;return}}pendingDestination=null;if(url.href!==location.href)history.pushState({collection:c.handle},'',url);engine.navigate(c.progress)}
function render(state){
 updateJourney(state);
 const trip=state.traversal;travelHUD.hidden=!trip;if(trip){travelLabel.textContent=acts[trip.domain][0];travelStep.textContent='FIELD FOLD '+trip.step+' / '+trip.total;document.body.dataset.traversal='active'}else{document.body.dataset.traversal='idle';if(pendingDestination){const dest=byHandle(pendingDestination);if(dest&&!state.exploring&&Math.abs(state.progress-dest.progress)<.002){const url=new URL(location.href);url.searchParams.set('collection',dest.handle);if(url.href!==location.href)history.pushState({collection:dest.handle},'',url)}pendingDestination=null}}
 const result=chamberAt(state.progress,state.exploring),c=result?.chamber??null,arrivalFactor=Number.isFinite(state.arrival)?state.arrival:1,next=!!c&&result.settle*arrivalFactor>.12;
 if((c?.handle??null)!==active){active=c?.handle??null;hoverSlot=focusSlot=-1;exhibition.render(collectionState(catalog,active));updateLayout(true);updatePaths(active);title.textContent=c?.title??'';desc.textContent=c?.description??'';if(c){link.href=rail.querySelector('[data-collection="'+c.handle+'"]')?.href??c.url;link.textContent='Browse '+c.name;panel.style.setProperty('--chamber-accent','rgb('+c.tint.map(v=>Math.round(v*255)).join(' ')+')')}for(const a of rail.querySelectorAll('[data-collection]')){if(a.dataset.collection===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}layoutDirty=true}
 if(next!==visible){visible=next;panel.hidden=!next;if(!next){exhibition.close();if(sliding){stopSlide();position=page;paintSlide()}}layoutDirty=true}
 const arrival=(result?.settle??0)*arrivalFactor;panel.style.setProperty('--arrival',String(arrival));
 // At a partially formed destination, links must not be invisible focus targets.
 panel.inert=arrival<.38;if(panel.inert)exhibition.close();
 document.body.dataset.chamber=arrival>.38&&next?active:'';
 fallback.hidden=state.renderer!=='static';document.body.dataset.nativeEnhanced=String(nativeHost&&state.renderer==='webgl2');
 if(layoutDirty){const bounds=panel.getBoundingClientRect(),galleryBounds=gallery.getBoundingClientRect();rects=next?stages.map(el=>{const r=el.getBoundingClientRect();return capacity===1?clipSurface(clipSurface(r,galleryBounds),bounds):clipSurface(r,bounds)}):[];layoutDirty=false}
 const appearance=displayPresentation(state,rects,innerWidth,innerHeight);const inspected=exhibition.selected;if(inspected&&c){const measured=[exhibition.stage.getBoundingClientRect()],profile=inspectionProfile(inspected,c.style,c.tint);return {...appearance,settle:1,style:profile.style,tint:profile.tint,anchors:surfaceAnchors(measured,innerWidth,innerHeight),focus:surfaceFocus(measured,0,innerWidth,innerHeight),inspection:1,seed:profile.seed}}const selected=focusSlot>=0?focusSlot:hoverSlot;return {...appearance,settle:appearance.settle*arrivalFactor,focus:surfaceFocus(rects,selected,innerWidth,innerHeight)};
}
window.addEventListener('resize',()=>{swipe=null;updateLayout();engine?.invalidate()});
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
