import {mountExperience} from './experience.js';
import {toggleSaved,chooseDestination,sanitizeIds,itemId} from './journey.js';
const e=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
const store='https://eduvhf-zd.myshopify.com';
const key='smi-journey-v1';
function load(){try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{return {}}}
function persist(state){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function anchor(label,href,cls='secondary'){const a=e('a',cls,label);a.href=href;return a}
function img(src,alt){const el=e('img');el.src=src;el.alt=alt;el.loading='lazy';el.width=600;el.height=600;el.addEventListener('error',()=>{const fallback=e('span','image-fallback','◈');fallback.setAttribute('aria-label','Preview image unavailable');el.replaceWith(fallback)},{once:true});return el}
async function init(){
 const response=await fetch(new URL('./collections.json',import.meta.url));if(!response.ok)throw Error('Fixtures unavailable');const realms=await response.json();
 const ids=realms.map(r=>r.id),items=new Map(realms.flatMap(r=>r.products.map((p,n)=>[itemId(r.id,n),{p,r,n}]))),saved=load();
 const state={saved:sanitizeIds(saved.saved,[...items.keys()]),visited:sanitizeIds(saved.visited,ids)};
 const scenes=document.querySelector('#scenes'),nav=document.querySelector('#chapters'),map=document.querySelector('#map-destinations'),journal=document.querySelector('#journal'),journalItems=document.querySelector('#journal-items');
 const saveButtons=new Map(),mapLinks=new Map(),railLinks=new Map();let journalTrigger=null;
 scenes.replaceChildren();
 function refresh(){persist(state);document.querySelector('#saved-count').textContent=state.saved.length;document.querySelector('#discovery-count').textContent=state.visited.length+' / '+ids.length+' destinations explored';
 for(const [id,button] of saveButtons){const selected=state.saved.includes(id);button.setAttribute('aria-pressed',String(selected));button.textContent=selected?'✓ Saved to journal':'＋ Save discovery'}
 for(const [id,a] of mapLinks){const visited=state.visited.includes(id);a.dataset.visited=String(visited);a.querySelector('.map-status').textContent=visited?'Explored':'Discover'}
 for(const [id,a] of railLinks){a.dataset.visited=String(state.visited.includes(id))}
 journalItems.replaceChildren();if(!state.saved.length)journalItems.append(e('p','empty-journal','No discoveries yet. Inspect an item and save it to your journal.'));
 for(const id of state.saved){const {p,r,n}=items.get(id),row=e('div','journal-item'),copy=e('div');copy.append(e('strong',null,p.name),e('p','sample',r.realm));const go=anchor('Revisit item','#'+r.id+'-vault','secondary');go.addEventListener('click',()=>{selectors.get(r.id)?.(n);journal.close()});copy.append(go);const remove=e('button','quiet','Remove');remove.type='button';remove.addEventListener('click',()=>{state.saved=toggleSaved(state.saved,id);refresh();document.querySelector('#journal-close').focus()});row.append(img(p.image,''),copy,remove);journalItems.append(row)}}
 const selectors=new Map();
 for(const [i,r] of realms.entries()){
   const mapLink=anchor('','#'+r.id,'map-node');mapLink.style.setProperty('--realm',r.accent);mapLink.dataset.realm=r.id;mapLink.append(e('span','map-symbol',r.symbol),e('strong',null,r.realm),e('span','map-subtitle',r.label),e('small','map-status','Discover'));map.append(mapLink);mapLinks.set(r.id,mapLink);
   const link=anchor(r.number+' / '+r.realm,'#'+r.id,'');nav.append(link);railLinks.set(r.id,link);
   const chapter=e('section','chapter');chapter.id=r.id;chapter.dataset.scene='';chapter.dataset.accent=r.accent;chapter.style.setProperty('--chapter-accent',r.accent);
   const intro=e('div','chapter-intro glass'),world=e('div','realm-backdrop');world.style.backgroundImage='url("'+r.art+'")';world.setAttribute('aria-hidden','true');
   const copy=e('div','scene-copy');copy.append(e('p','eyebrow','CHAPTER '+r.number+' / '+r.label.toUpperCase()),e('p','chapter-kicker',r.subtitle),e('h2',null,r.realm),e('p',null,r.lore),anchor('Explore the collection ↓','#'+r.id+'-vault','primary'));
   const media=e('div','chapter-media');if(r.media?.src){const v=e('video');v.src=r.media.src;v.poster=r.media.poster||r.art;v.muted=true;v.playsInline=true;v.preload='metadata';v.dataset.scrub='';v.setAttribute('aria-hidden','true');v.addEventListener('error',()=>v.replaceWith(img(r.art,'')),{once:true});media.append(v)}else {const emblem=e('div','realm-emblem',r.symbol);emblem.setAttribute('aria-hidden','true');media.append(emblem)}
   intro.append(world,copy,media);chapter.append(intro);
   const bar=e('div','inventory-heading');bar.append(e('div','eyebrow',"MERCHANT'S INVENTORY"),e('span','sample',r.products.length+' PREVIEW FINDS'));chapter.append(bar);
   const vault=e('div','vault');vault.id=r.id+'-vault';const tiles=e('div','tiles'),details=e('div','details glass');const buttons=[];let current=null;
   function select(n){const p=r.products[n];if(!p)return;if(current!==null)saveButtons.delete(itemId(r.id,current));current=n;const id=itemId(r.id,n);buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===n)));const title=e('h3',null,p.name),announce=e('p','sample','ILLUSTRATIVE MERCHANDISE / NOT FOR SALE');title.setAttribute('aria-live','polite');const save=e('button','save-find','＋ Save discovery');save.type='button';save.addEventListener('click',()=>{state.saved=toggleSaved(state.saved,id);refresh()});saveButtons.set(id,save);details.replaceChildren(img(p.image,p.name),announce,title,e('p','item-price','Sample price: $'+p.price),save,anchor('Shop '+r.label+' ↗',store+'/collections/'+r.catalog,'primary'));refresh()}
   r.products.forEach((p,n)=>{const b=e('button','tile');b.type='button';b.append(img(p.image,''),e('span',null,p.name),e('small','tile-price','$'+p.price));b.addEventListener('click',()=>select(n));buttons.push(b);tiles.append(b)});selectors.set(r.id,select);select(0);vault.append(tiles,details);chapter.append(vault);
   const next=realms[(i+1)%realms.length];const trail=e('div','trail');trail.append(e('span','eyebrow',i===realms.length-1?'RETURN TO THE PASSAGE':'CONTINUE YOUR JOURNEY'),anchor(i===realms.length-1?'World map ↑':next.realm+' →',i===realms.length-1?'#map':'#'+next.id));chapter.append(trail);scenes.append(chapter);
 }
 document.querySelector('#surprise').addEventListener('click',()=>{const id=chooseDestination(ids,state.visited);if(id){location.hash=id;document.getElementById(id)?.scrollIntoView({block:'start'})}});
 document.querySelector('#journal-open').addEventListener('click',e=>{journalTrigger=e.currentTarget;journal.showModal();document.querySelector('#journal-close').focus()});document.querySelector('#journal-close').addEventListener('click',()=>journal.close());journal.addEventListener('close',()=>journalTrigger?.focus({preventScroll:true}));
 document.addEventListener('smi:scenechange',event=>{const id=event.detail?.id;if(ids.includes(id)&&!state.visited.includes(id)){state.visited.push(id);refresh()}});
 refresh();mountExperience();
}
init().catch(error=>{console.error(error);document.querySelector('#scenes').textContent='Preview unavailable. Use the live catalog link above.';mountExperience()});
