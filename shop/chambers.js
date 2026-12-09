// Presentation metadata only. Shopify retains catalog, prices, availability and fulfillment.
import {acts} from '../art/score.js';
import {connections} from '../art/explore.js';
export const shopOrigin='https://eduvhf-zd.myshopify.com';
export const chambers=Object.freeze([
 {handle:'tabletop-gaming',name:'Tabletop & Gaming',title:'The crystalline vault',description:'Objects for the stories you bring to life.',movement:4,style:[6,.08,.85,.8],tint:[.30,.75,.64]},
 {handle:'apparel',name:'Apparel',title:'The woven current',description:'Forms, textures and distinctive silhouettes.',movement:6,style:[4,.18,.25,.65],tint:[.48,.60,.92]},
 {handle:'accessories',name:'Accessories',title:'The golden orbit',description:'Small objects, individual character.',movement:8,style:[8,.05,.45,.85],tint:[.92,.63,.35]},
 {handle:'technology-gear',name:'Technology & Gear',title:'Impossible architecture',description:'Purposeful equipment and everyday tools.',movement:10,style:[4,.09,1,.8],tint:[.35,.77,.95]},
 {handle:'heritage-leather',name:'Heritage & Leather',title:'The breathing architecture',description:'Material character and enduring design.',movement:12,style:[5,.14,.35,.65],tint:[.84,.48,.29]},
 {handle:'superior-mi-originals',name:'Superior MI Originals',title:'The synthesis',description:'A destination for original creations.',movement:16,style:[7,.13,.75,.9],tint:[.58,.83,.90]}
].map(c=>Object.freeze({...c,progress:(c.movement-1)/(acts.length-1),url:shopOrigin+'/collections/'+c.handle})));
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function chamberAt(progress,exploring=false){if(exploring||!Number.isFinite(progress))return null;let best=null,d=Infinity;for(const c of chambers){const n=Math.abs(progress-c.progress);if(n<d){best=c;d=n}}const settle=smooth(1-d/.038);return settle>0?{chamber:best,settle}:null}
export function byHandle(handle){return chambers.find(c=>c.handle===handle)??null}
export function presentation(state){const a=chamberAt(state.progress,state.exploring);return a?{settle:a.settle,tint:a.chamber.tint}:{settle:0,tint:[0,0,0]}}

export const DISPLAY_CAP=3;
// Convert actual DOM surface rectangles to the shader's viewport-height coordinate
// convention. The same rectangles reserve space for future real product media.
export function surfaceAnchors(rects,width,height){
 const out=new Float32Array(DISPLAY_CAP*4);
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return out;
 for(let i=0;i<Math.min(DISPLAY_CAP,rects.length);i++){const r=rects[i];if(!r||![r.left,r.top,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0)continue;
 out.set([(2*r.left+r.width-width)/height,(height-2*r.top-r.height)/height,r.width/height,r.height/height],i*4)}
 return out;
}
export function displayPresentation(state,rects,width,height){
 const a=chamberAt(state.progress,state.exploring);
 return a?{...presentation(state),style:a.chamber.style,anchors:surfaceAnchors(rects,width,height)}:{...presentation(state),style:[0,0,0,0],anchors:new Float32Array(DISPLAY_CAP*4)};
}

// Derive collection pathways from the existing directed mathematical graph.
// BFS terminates at a collection; no separately maintained commerce graph.
export function connectedChambers(handle,limit=2){
 const start=byHandle(handle);if(!start)return [];
 const visited=new Set([start.movement-1]),queue=[[start.movement-1,[]]],found=[];
 while(queue.length&&found.length<limit){
  const [domain,path]=queue.shift();
  for(const [next,label] of connections[domain]??[]){
   if(visited.has(next))continue;visited.add(next);const route=[...path,{domain:next,label}];
   const dest=chambers.find(c=>c.movement-1===next);
   if(dest){found.push({chamber:dest,path:route});if(found.length>=limit)break}
   else queue.push([next,route]);
  }
 }
 return found;
}
export function exhibitionCount(state){
 if(state.status==='ready')return Math.min(DISPLAY_CAP,state.products.length);
 return state.status==='empty'?0:DISPLAY_CAP;
}
// Focus is a generic optical surface index. Missing surfaces remain neutral.
export function surfaceFocus(rects,index,width,height){
 if(!Number.isInteger(index)||index<0||index>=DISPLAY_CAP)return [0,0,0,0];
 const r=surfaceAnchors(rects,width,height);return Array.from(r.slice(index*4,index*4+4));
}

// Stable optical identity, not a claim about a product's physical material.
export function inspectionProfile(id,style,tint){
 let h=2166136261;for(const c of String(id)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
 const seed=(h>>>0)/4294967295,angle=seed*Math.PI*2;
 return {style:[Math.max(3,Math.min(10,style[0]+Math.round(seed*4)-2)),style[1],style[2],style[3]],tint:tint.map((v,i)=>Math.max(0,Math.min(1,v*(.85+.15*Math.cos(angle+i*2.094))+.08))),seed};
}
