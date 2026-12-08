import {mountSubstrate} from '../art/engine.js';
import {chamberAt,byHandle,displayPresentation,shopOrigin,connectedChambers,surfaceFocus} from './chambers.js';
import {readCatalog,collectionState} from './catalog.js';
import {mountExhibition} from './exhibition.js';
const panel=document.querySelector('#chamber'),title=document.querySelector('#chamber-title'),desc=document.querySelector('#chamber-desc'),link=document.querySelector('#collection-link'),rail=document.querySelector('#collection-rail'),fallback=document.querySelector('#shop-fallback');
const stages=[...panel.querySelectorAll('.exhibit-stage')],controls=document.querySelector('#shop-controls');
const nativeHost=document.body.dataset.nativeStore==='true',catalogOrigin=nativeHost?location.origin:shopOrigin;
const catalog=readCatalog(document.querySelector('#substrate-catalog'),catalogOrigin),exhibition=mountExhibition(panel,document.querySelector('#product-inspector'));
const paths=panel.querySelector('#chamber-paths');let active=null,engine=null,visible=false,rects=[],layoutDirty=true,hoverSlot=-1,focusSlot=-1;
function updatePaths(handle){paths.replaceChildren();for(const {chamber,path} of connectedChambers(handle)){const a=document.createElement('a');a.dataset.destination=chamber.handle;a.href=rail.querySelector('[data-collection="'+chamber.handle+'"]')?.href??chamber.url;a.textContent=chamber.name;a.title=path.map(p=>p.label).join(' → ');const span=document.createElement('span');span.textContent=path.length===1?'Direct connection':'Via '+path.length+' field folds';a.append(span);paths.append(a)}paths.hidden=!paths.children.length}
function navigateCollection(c){if(!c||!engine)return;exhibition.close();const url=new URL(location.href);url.searchParams.set('collection',c.handle);if(url.href!==location.href)history.pushState(null,'',url);engine.navigate(c.progress)}
function render(state){
 const result=chamberAt(state.progress,state.exploring),c=result?.chamber??null,next=!!c&&result.settle>.12;
 if((c?.handle??null)!==active){active=c?.handle??null;hoverSlot=focusSlot=-1;exhibition.render(collectionState(catalog,active));updatePaths(active);title.textContent=c?.title??'';desc.textContent=c?.description??'';if(c){link.href=rail.querySelector('[data-collection="'+c.handle+'"]')?.href??c.url;link.textContent='Browse '+c.name;panel.style.setProperty('--chamber-accent','rgb('+c.tint.map(v=>Math.round(v*255)).join(' ')+')')}for(const a of rail.querySelectorAll('[data-collection]')){if(a.dataset.collection===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}layoutDirty=true}
 if(next!==visible){visible=next;panel.hidden=!next;if(!next)exhibition.close();layoutDirty=true}
 const arrival=result?.settle??0;panel.style.setProperty('--arrival',String(arrival));
 // At a partially formed destination, links must not be invisible focus targets.
 panel.inert=arrival<.38;if(panel.inert)exhibition.close();
 document.body.dataset.chamber=arrival>.38&&next?active:'';
 fallback.hidden=state.renderer!=='static';document.body.dataset.nativeEnhanced=String(nativeHost&&state.renderer==='webgl2');
 if(layoutDirty){rects=next?stages.map(el=>el.getBoundingClientRect()):[];layoutDirty=false}
 const appearance=displayPresentation(state,rects,innerWidth,innerHeight);const selected=focusSlot>=0?focusSlot:hoverSlot;return {...appearance,focus:surfaceFocus(rects,selected,innerWidth,innerHeight)};
}
window.addEventListener('resize',()=>{layoutDirty=true});
stages.forEach((stage,i)=>{stage.addEventListener('pointerenter',()=>{hoverSlot=i;engine?.invalidate()});stage.addEventListener('pointerleave',()=>{if(hoverSlot===i)hoverSlot=-1;engine?.invalidate()});stage.addEventListener('focusin',()=>{focusSlot=i;engine?.invalidate()});stage.addEventListener('focusout',()=>{if(focusSlot===i)focusSlot=-1;engine?.invalidate()})});
// Opening an inspection stops the authored journey at the chamber anchor. Native
// dialog isolates the catalog controls from art gestures and preserves keyboard focus.
panel.addEventListener('click',e=>{if(e.target.closest('.exhibit-inspect')&&active&&engine)engine.navigate(byHandle(active).progress)});
if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>{layoutDirty=true});observer.observe(panel);for(const stage of stages)observer.observe(stage)}
controls.addEventListener('click',()=>{const open=document.body.classList.toggle('shop-expanded');controls.setAttribute('aria-expanded',String(open));controls.textContent=open?'Hide art controls':'Art controls';layoutDirty=true});
try{engine=mountSubstrate({present:render,onState:state=>{if(state.renderer==='static')render(state)}});document.body.dataset.shopPreview='ready';const requested=byHandle(new URLSearchParams(location.search).get('collection'));if(requested)engine.navigate(requested.progress);
 rail.addEventListener('click',e=>{const a=e.target.closest('[data-collection]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||engine.getState().renderer==='static')return;const c=byHandle(a.dataset.collection);if(!c)return;e.preventDefault();navigateCollection(c)});
 paths.addEventListener('click',e=>{const a=e.target.closest('[data-destination]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||engine.getState().renderer==='static')return;const c=byHandle(a.dataset.destination);if(c){e.preventDefault();navigateCollection(c)}});
 window.addEventListener('popstate',()=>{const c=byHandle(new URLSearchParams(location.search).get('collection'));engine.navigate(c?.progress??0)});
}catch(error){console.warn(error);fallback.hidden=false;document.body.dataset.shopPreview='fallback'}
