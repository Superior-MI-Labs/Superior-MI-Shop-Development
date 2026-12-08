// Read-only presentation contract. Shopify owns product membership, money,
// availability, variants and purchase routes. Nothing here creates or stores inventory.
import {byHandle,DISPLAY_CAP} from './chambers.js';
const str=v=>typeof v==='string'?v.trim():'';
function productUrl(value,origin){
 try{const u=new URL(value,origin),base=new URL(origin);if(u.origin!==base.origin||u.username||u.password||!/^\/((?:[a-z]{2,3}(?:-[a-z0-9]{2,8})*)\/)?products\/[^/]+\/?$/i.test(u.pathname))return null;return u.href}catch{return null}
}
function imageUrl(value,origin){
 if(!str(value))return null;try{const u=new URL(value,origin);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}
}
export function normalizeProduct(raw,origin){
 if(!raw||typeof raw!=='object')return null;const id=str(raw.id),title=str(raw.title),url=productUrl(raw.url,origin);
 if(!id||!title||!url||typeof raw.available!=='boolean')return null;
 return {id,title,url,available:raw.available,image:imageUrl(raw.image,origin),alt:str(raw.alt)||title,priceLabel:str(raw.priceLabel),description:str(raw.description)};
}
export function normalizeCollection(handle,raw,origin){
 if(!byHandle(handle)||!Array.isArray(raw))return {status:'unavailable',products:[]};
 const seen=new Set(),products=[];for(const item of raw){const p=normalizeProduct(item,origin);if(!p||seen.has(p.id))continue;seen.add(p.id);products.push(p);if(products.length===DISPLAY_CAP)break}
 // Bad nonempty provider data is not the same as a verified empty collection.
 return {status:products.length?'ready':raw.length?'unavailable':'empty',products};
}
export function readCatalog(root,origin){
 const collections=new Map();if(!root)return collections;
 for(const node of root.querySelectorAll('[data-catalog-collection]')){
  const handle=node.dataset.catalogCollection;if(!byHandle(handle)||collections.has(handle)||node.dataset.catalogState!=='ready')continue;
  const raw=Array.from(node.querySelectorAll('[data-product-id]'),el=>({id:el.dataset.productId,title:el.dataset.productTitle,url:el.dataset.productUrl,available:el.dataset.productAvailable==='true'?true:el.dataset.productAvailable==='false'?false:null,image:el.dataset.productImage,alt:el.dataset.productAlt,priceLabel:el.dataset.productPrice,description:el.dataset.productDescription}));
  collections.set(handle,normalizeCollection(handle,raw,origin));
 }
 return collections;
}
export function collectionState(catalog,handle){return catalog.get(handle)??{status:'unavailable',products:[]}}
