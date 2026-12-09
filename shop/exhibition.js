import {exhibitionCount} from './chambers.js';
// Accessible product presentation. Render only on collection changes, never per frame.
export function mountExhibition(panel,dialog,onChange=()=>{}){
 const slots=[...panel.querySelectorAll('.exhibit-slot')],notice=panel.querySelector('#catalog-notice');
 const heading=dialog.querySelector('#inspect-title'),image=dialog.querySelector('#inspect-image'),price=dialog.querySelector('#inspect-price'),desc=dialog.querySelector('#inspect-description'),availability=dialog.querySelector('#inspect-availability'),link=dialog.querySelector('#inspect-link');
 let selected=null,source=null,products=[];const stage=dialog.querySelector('#inspection-stage');
 function inspect(p,button){
  selected=p.id;source=button;heading.textContent=p.title;price.textContent=p.priceLabel;price.hidden=!p.priceLabel;desc.textContent=p.description;desc.hidden=!p.description;availability.textContent=p.available?'Available · confirm options on Shopify':'Currently unavailable';link.href=p.url;link.textContent='View product on Shopify';image.hidden=!p.image;
  if(p.image){image.src=p.image;image.alt=p.alt}else{image.removeAttribute('src');image.alt=''}
  stage.dataset.hasImage=String(!!p.image);if(!dialog.open)dialog.showModal();onChange();
 }
 function close(){if(dialog.open){dialog.close();selected=null;onChange()}}
 dialog.addEventListener('close',()=>{if(dialog.open)return;selected=null;onChange();if(source?.isConnected&&!source.hidden&&!panel.hidden&&!panel.inert)source.focus({preventScroll:true});source=null});
 function render(state){
  close();products=state.products;
  notice.textContent=state.status==='empty'?'This collection is currently empty.':state.status==='unavailable'?'Catalog not connected in this preview. Browse the collection in Shopify.':'Select an item to inspect it, or open the full collection.';
  panel.dataset.catalogStatus=state.status;const count=exhibitionCount(state);panel.dataset.displayCount=String(count);
  slots.forEach((slot,i)=>{
   slot.hidden=i>=count;const p=products[i],stage=slot.querySelector('.exhibit-stage'),button=slot.querySelector('.exhibit-inspect'),img=button.querySelector('img'),name=slot.querySelector('.exhibit-name'),money=slot.querySelector('.exhibit-price');
   button.hidden=!p;stage.classList.toggle('occupied',!!p);name.textContent=p?.title??String(i+1).padStart(2,'0')+' / Reserved surface';money.textContent=p?.priceLabel??'';money.hidden=!p?.priceLabel;
   if(p){button.setAttribute('aria-label','Inspect '+p.title);img.hidden=!p.image;if(p.image){img.src=p.image;img.alt=p.alt}else{img.removeAttribute('src');img.alt=''}button.querySelector('.no-image').hidden=!!p.image;button.onclick=()=>inspect(p,button)}else{img.removeAttribute('src');img.alt='';button.onclick=null;button.removeAttribute('aria-label')}
  });
 }
 return {render,close,get selected(){return dialog.open?selected:null},get stage(){return stage}};
}
