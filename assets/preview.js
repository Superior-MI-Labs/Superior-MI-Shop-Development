import {mountExperience} from './experience.js';
import {geometry,glassFragments} from './dimensional.js';
const store='https://eduvhf-zd.myshopify.com';
const e=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
function anchor(label,href,cls){const a=e('a',cls,label);a.href=href;return a}
function img(src,alt){const el=e('img');el.src=src;el.alt=alt;el.loading='lazy';el.width=600;el.height=600;el.addEventListener('error',()=>el.replaceWith(e('span','image-fallback','Product image unavailable')),{once:true});return el}
const passageSpecs=[
 {mode:'fold',label:'01 / THE CURRENT',title:'Infinity begins within.',description:'Follow the light as it folds into ever smaller worlds.',accent:'#315e78'},
 {mode:'mirror',label:'02 / REFLECTION',title:'A reflection of infinity.',description:'One pattern becomes another. Every detail belongs to the whole.',accent:'#526b92'},
 {mode:'orbit',label:'03 / CONNECTION',title:'All things converge.',description:'Across the current, form emerges from motion.',accent:'#98724e'}
];
function makeGlassSheet(){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 800 420');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('class','fragment-sheet');svg.setAttribute('data-fragment-sheet','');svg.setAttribute('aria-hidden','true');
 for(const s of glassFragments()){const p=document.createElementNS(ns,'polygon');p.setAttribute('points',s.points.map(q=>q.join(',')).join(' '));p.setAttribute('class','fragment facet-'+s.index%5);svg.append(p)}return svg}
function makePassage(spec){const section=e('section','passage');section.dataset.passage=spec.mode;section.dataset.scene='';section.dataset.accent=spec.accent;section.style.setProperty('--passage-accent',spec.accent);
 const visual=e('div','passage-visual');visual.setAttribute('aria-hidden','true');const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 800 420');svg.setAttribute('preserveAspectRatio','xMidYMid meet');
 for(const cls of ['passage-echo','passage-path']){const p=document.createElementNS(ns,'path');p.setAttribute('class',cls);p.setAttribute('d',geometry(spec.mode,.5));svg.append(p)}
 visual.append(e('div','passage-halo'),svg,e('div','passage-lens'));section.append(makeGlassSheet());const caption=e('div','passage-caption glass etched');caption.append(e('p','eyebrow',spec.label),e('h2',null,spec.title),e('p',null,spec.description));section.append(visual,caption);return section}
async function init(){
 const response=await fetch(new URL('./collections.json',import.meta.url));if(!response.ok)throw Error('Fixtures unavailable');const collections=await response.json();
 const scenes=document.querySelector('#scenes'),nav=document.querySelector('#chapters');scenes.replaceChildren();
 for(const [i,c] of collections.entries()){if(!c.products?.length)continue;const number=String(i+1).padStart(2,'0'),link=anchor('','#'+c.id);link.append(e('small',null,number),e('span',null,c.label));nav.append(link);
 const passage=passageSpecs[i%passageSpecs.length];scenes.append(makePassage(passage));
 const chapter=e('section','chapter');chapter.id=c.id;chapter.dataset.scene='';chapter.dataset.accent=c.accent;chapter.dataset.mode=passage.mode;chapter.style.setProperty('--chapter-accent',c.accent);
 const heading=e('div','chapter-heading');heading.append(e('p','eyebrow','COLLECTION / '+number),e('span',null,c.label.toUpperCase()));chapter.append(heading);
 const showcase=e('div','showcase'),copy=e('div','showcase-copy glass etched');copy.dataset.plane='description';copy.dataset.side=String(i%2?1:-1);copy.append(e('p','eyebrow',c.label.toUpperCase()),e('h2',null,c.title),e('p',null,c.description),anchor('Shop '+c.label+' ↗',store+'/collections/'+c.catalog,'primary'));
 const stage=e('div','feature-stage glass'),media=e('div');stage.dataset.plane='feature';stage.dataset.side=String(i%2?-1:1);stage.append(media);stage.append(e('span','glass-reflection'));const stageLabel=e('span','stage-caption','01 / '+String(c.products.length).padStart(2,'0'));stage.append(stageLabel);const copySlot=e('div','plane-slot copy-slot'),stageSlot=e('div','plane-slot stage-slot');copySlot.append(copy);stageSlot.append(stage);showcase.append(makeGlassSheet(),copySlot,stageSlot);showcase.dataset.direction=String(i%2);chapter.append(showcase);
 const info=e('div','feature-info glass'),infoCopy=e('div'),name=e('h3'),price=e('span','feature-price');infoCopy.append(name,e('p',null,'Illustrative product · not for sale'));info.append(infoCopy,price);info.dataset.plane='detail';info.dataset.side=String(i%2?-1:1);const infoSlot=e('div','plane-slot info-slot');infoSlot.append(info);chapter.append(infoSlot);
 const productHeader=e('div','product-header');productHeader.append(e('p','eyebrow','EXPLORE THE STYLES'),e('span','sample','SELECT TO INSPECT'));chapter.append(productHeader);
 const products=e('div','products'),buttons=[];let selected=-1;
 function select(n){if(n===selected)return;selected=n;const p=c.products[n];buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(n===j)));name.textContent=p.name;price.textContent='Sample $'+p.price;stageLabel.textContent=String(n+1).padStart(2,'0')+' / '+String(c.products.length).padStart(2,'0');media.replaceChildren(img(p.image,p.name))}
 c.products.forEach((p,n)=>{const b=e('button','product');b.type='button';b.setAttribute('aria-pressed','false');b.append(img(p.image,''),e('strong',null,p.name),e('small',null,'Sample $'+p.price));b.addEventListener('click',()=>select(n));buttons.push(b);b.dataset.plane='card';b.dataset.side=String(n%2?1:-1);const slot=e('div','plane-slot product-slot');slot.append(b);products.append(slot)});select(0);
 // Optional video is a decorative scene asset, separate from accurate product inspection.
 if(c.media?.src){const video=e('video');video.src=c.media.src;video.poster=c.media.poster||c.products[0].image;video.muted=true;video.playsInline=true;video.preload='metadata';video.dataset.scrub='';video.setAttribute('aria-hidden','true');video.addEventListener('error',()=>video.remove(),{once:true});video.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.18;z-index:-1;pointer-events:none';showcase.prepend(video)}
 chapter.append(products);const next=collections[i+1];chapter.append(anchor(next?'Next: '+next.label+' ↓':'Discover more ↓',next?'#'+next.id:'#about','chapter-next'));scenes.append(chapter)}
 mountExperience();
}
init().catch(error=>{console.error(error);document.querySelector('#scenes').textContent='Preview unavailable. Browse the live catalog using the navigation.';mountExperience()});
