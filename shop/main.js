import {mountSubstrate} from '../art/engine.js';
import {chamberAt,byHandle,displayPresentation,shopOrigin} from './chambers.js';
import {readCatalog,collectionState} from './catalog.js';
import {mountExhibition} from './exhibition.js';
const panel=document.querySelector('#chamber'),title=document.querySelector('#chamber-title'),desc=document.querySelector('#chamber-desc'),link=document.querySelector('#collection-link'),rail=document.querySelector('#collection-rail'),fallback=document.querySelector('#shop-fallback');
const stages=[...panel.querySelectorAll('.exhibit-stage')],controls=document.querySelector('#shop-controls');
const nativeHost=document.body.dataset.nativeStore==='true',catalogOrigin=nativeHost?location.origin:shopOrigin;
const catalog=readCatalog(document.querySelector('#substrate-catalog'),catalogOrigin),exhibition=mountExhibition(panel,document.querySelector('#product-inspector'));
let active=null,engine=null,visible=false,rects=[],layoutDirty=true;
function render(state){
 const result=chamberAt(state.progress,state.exploring),c=result?.chamber??null,next=!!c&&result.settle>.12;
 if((c?.handle??null)!==active){active=c?.handle??null;exhibition.render(collectionState(catalog,active));title.textContent=c?.title??'';desc.textContent=c?.description??'';if(c){link.href=rail.querySelector('[data-collection="'+c.handle+'"]')?.href??c.url;link.textContent='Browse '+c.name;panel.style.setProperty('--chamber-accent','rgb('+c.tint.map(v=>Math.round(v*255)).join(' ')+')')}for(const a of rail.querySelectorAll('[data-collection]')){if(a.dataset.collection===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}layoutDirty=true}
 if(next!==visible){visible=next;panel.hidden=!next;if(!next)exhibition.close();layoutDirty=true}
 const arrival=result?.settle??0;panel.style.setProperty('--arrival',String(arrival));
 // At a partially formed destination, links must not be invisible focus targets.
 panel.inert=arrival<.38;if(panel.inert)exhibition.close();
 document.body.dataset.chamber=arrival>.38&&next?active:'';
 fallback.hidden=state.renderer!=='static';document.body.dataset.nativeEnhanced=String(nativeHost&&state.renderer==='webgl2');
 if(layoutDirty){rects=next?stages.map(el=>el.getBoundingClientRect()):[];layoutDirty=false}
 return displayPresentation(state,rects,innerWidth,innerHeight);
}
window.addEventListener('resize',()=>{layoutDirty=true});
// Opening an inspection stops the authored journey at the chamber anchor. Native
// dialog isolates the catalog controls from art gestures and preserves keyboard focus.
panel.addEventListener('click',e=>{if(e.target.closest('.exhibit-inspect')&&active&&engine)engine.navigate(byHandle(active).progress)});
if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>{layoutDirty=true});observer.observe(panel);for(const stage of stages)observer.observe(stage)}
controls.addEventListener('click',()=>{const open=document.body.classList.toggle('shop-expanded');controls.setAttribute('aria-expanded',String(open));controls.textContent=open?'Hide art controls':'Art controls';layoutDirty=true});
try{engine=mountSubstrate({present:render,onState:state=>{if(state.renderer==='static')render(state)}});document.body.dataset.shopPreview='ready';const requested=byHandle(new URLSearchParams(location.search).get('collection'));if(requested)engine.navigate(requested.progress);
 rail.addEventListener('click',e=>{const a=e.target.closest('[data-collection]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||engine.getState().renderer==='static')return;const c=byHandle(a.dataset.collection);if(!c)return;e.preventDefault();const url=new URL(location.href);url.searchParams.set('collection',c.handle);history.pushState(null,'',url);engine.navigate(c.progress)});
 window.addEventListener('popstate',()=>{const c=byHandle(new URLSearchParams(location.search).get('collection'));engine.navigate(c?.progress??0)});
}catch(error){console.warn(error);fallback.hidden=false;document.body.dataset.shopPreview='fallback'}
