import {mountSubstrate} from '../art/engine.js';
import {chambers,chamberAt,byHandle,presentation,shopOrigin} from './chambers.js';
const panel=document.querySelector('#chamber'),title=document.querySelector('#chamber-title'),desc=document.querySelector('#chamber-desc'),link=document.querySelector('#collection-link'),rail=document.querySelector('#collection-rail'),fallback=document.querySelector('#shop-fallback');
let active=null,engine=null;
function render(state){
 const result=chamberAt(state.progress,state.exploring),c=result?.chamber??null,visible=!!c&&result.settle>.38;
 if(c?.handle!==active){active=c?.handle??null;title.textContent=c?.title??'';desc.textContent=c?.description??'';if(c){link.href=c.url;link.textContent='Browse '+c.name}for(const a of rail.querySelectorAll('[data-collection]')){if(a.dataset.collection===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}}
 panel.hidden=!visible;panel.style.setProperty('--arrival',String(result?.settle??0));document.body.dataset.chamber=visible?active:'';
 fallback.hidden=state.renderer!=='static';
}
try{engine=mountSubstrate({present:presentation,onState:render});document.body.dataset.shopPreview='ready';const requested=byHandle(new URLSearchParams(location.search).get('collection'));if(requested)engine.navigate(requested.progress);
 rail.addEventListener('click',e=>{const a=e.target.closest('[data-collection]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const c=byHandle(a.dataset.collection);if(!c)return;e.preventDefault();const url=new URL(location.href);url.searchParams.set('collection',c.handle);history.replaceState(null,'',url);engine.navigate(c.progress)});
}catch(error){console.warn(error);fallback.hidden=false;document.body.dataset.shopPreview='fallback'}
