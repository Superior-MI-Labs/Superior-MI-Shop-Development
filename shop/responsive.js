// Presentation adapts to the viewport, independently of the catalog and renderer.
export function layoutFor(width,height){
 if(height<=500&&width>height)return {name:'compact-landscape',capacity:1};
 if(width<600)return {name:'portrait',capacity:1};
 if(width<1000)return {name:'tablet',capacity:2};
 return {name:'wide',capacity:3};
}
export function pageFor(count,capacity,index=0){
 count=Math.max(0,Math.min(3,Math.floor(count)||0));capacity=Math.max(1,Math.min(3,Math.floor(capacity)||1));
 const pages=Math.max(1,Math.ceil(count/capacity)),page=Math.max(0,Math.min(pages-1,Math.floor(index)||0));
 return {page,pages,first:page*capacity,last:Math.min(count,(page+1)*capacity)};
}
