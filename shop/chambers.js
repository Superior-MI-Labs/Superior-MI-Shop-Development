// Presentation metadata only. Shopify retains catalog, prices, availability and fulfillment.
import {acts} from '../art/score.js';
export const shopOrigin='https://eduvhf-zd.myshopify.com';
export const chambers=Object.freeze([
 {handle:'tabletop-gaming',name:'Tabletop & Gaming',title:'The crystalline vault',description:'Objects for the stories you bring to life.',movement:4,tint:[.30,.75,.64]},
 {handle:'apparel',name:'Apparel',title:'The woven current',description:'Forms, textures and distinctive silhouettes.',movement:6,tint:[.48,.60,.92]},
 {handle:'accessories',name:'Accessories',title:'The golden orbit',description:'Small objects, individual character.',movement:8,tint:[.92,.63,.35]},
 {handle:'technology-gear',name:'Technology & Gear',title:'Impossible architecture',description:'Purposeful equipment and everyday tools.',movement:10,tint:[.35,.77,.95]},
 {handle:'heritage-leather',name:'Heritage & Leather',title:'The breathing architecture',description:'Material character and enduring design.',movement:12,tint:[.84,.48,.29]},
 {handle:'superior-mi-originals',name:'Superior MI Originals',title:'The synthesis',description:'A destination for original creations.',movement:16,tint:[.58,.83,.90]}
].map(c=>Object.freeze({...c,progress:(c.movement-1)/(acts.length-1),url:shopOrigin+'/collections/'+c.handle})));
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function chamberAt(progress,exploring=false){if(exploring||!Number.isFinite(progress))return null;let best=null,d=Infinity;for(const c of chambers){const n=Math.abs(progress-c.progress);if(n<d){best=c;d=n}}const settle=smooth(1-d/.038);return settle>0?{chamber:best,settle}:null}
export function byHandle(handle){return chambers.find(c=>c.handle===handle)??null}
export function presentation(state){const a=chamberAt(state.progress,state.exploring);return a?{settle:a.settle,tint:a.chamber.tint}:{settle:0,tint:[0,0,0]}}
