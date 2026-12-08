// Substrate: pure spatial timeline and camera contract. No DOM or renderer dependency.
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const ease=x=>{x=clamp(x);return clamp(x*x*x*(x*(x*6-15)+10))};
export const lerp=(a,b,t)=>a+(b-a)*t;
export const stations=Object.freeze([
 {id:'tabletop',label:'Tabletop & Gaming',title:'Worlds within worlds.',description:'Objects for the stories you bring to life.',accent:[.30,.75,.64],way:[1.1,-.45,6.5],curve:[2.3,.8],mode:0,items:['Arcane dice','Celestial dice','Obsidian dice'],shape:'dice',catalog:'tabletop-gaming'},
 {id:'apparel',label:'Apparel',title:'Wear your own story.',description:'Distinctive silhouettes, textures and details.',accent:[.48,.60,.92],way:[-1.35,.65,13.8],curve:[-2.6,.85],mode:1,items:['Northern hoodie','Embroidered cloak','Midnight jacket'],shape:'apparel',catalog:'apparel'},
 {id:'accessories',label:'Accessories',title:'Beauty in the details.',description:'Small objects that express an individual point of view.',accent:[.92,.63,.35],way:[1.25,.1,21],curve:[2.2,-1.2],mode:2,items:['Copper cuff','Leather bracelet','Silver pendant'],shape:'ring',catalog:'accessories'},
 {id:'technology',label:'Technology & Gear',title:'Thought becomes invention.',description:'An exploration of purposeful equipment and everyday tools.',accent:[.35,.77,.95],way:[-.9,-.8,28.3],curve:[-2.1,-.7],mode:3,items:['Precision controller','Compact toolkit','Desk instrument'],shape:'tech',catalog:'technology-gear'},
 {id:'heritage',label:'Heritage & Leather',title:'Time leaves its mark.',description:'Old-world forms, material character and enduring design.',accent:[.84,.48,.29],way:[.7,.85,35.7],curve:[1.5,1.5],mode:1,items:['Heritage satchel','Leather journal','Travel case'],shape:'bag',catalog:'heritage-leather'},
 {id:'originals',label:'Superior MI Originals',title:'Imagine what comes next.',description:'A space for future original creations and experiments.',accent:[.58,.83,.90],way:[0,0,43],curve:[-1.7,.65],mode:3,items:['Prism study','Current sculpture','Infinite Fold object'],shape:'crystal',catalog:'superior-mi-originals'}
]);
export function routeProgress(top,height,viewport,offset=0){return ease((offset-top)/Math.max(1,height-viewport+offset))}
export function journeyPose(progress,compact=false){
 const n=stations.length,t=clamp(progress,0,n),i=Math.min(n-1,Math.floor(t)),p=t-i,a=i?stations[i-1].way:[0,0,0],b=stations[i].way;
 const q=ease(p),arc=p===0||p===1?0:Math.sin(Math.PI*p)**2,k=compact?.55:1,curve=stations[i].curve;
 const position=[lerp(a[0],b[0],q)+curve[0]*arc*k,lerp(a[1],b[1],q)+curve[1]*arc*k,lerp(a[2],b[2],q)];
 const accent=(i?stations[i-1].accent:[.30,.62,.83]).map((v,j)=>lerp(v,stations[i].accent[j],q));
 return {position,look:[Math.sin(p*Math.PI*2)*arc*.45*k,Math.cos(p*Math.PI*2)*arc*.24*k,1],roll:Math.sin(p*Math.PI*2)*arc*.22*k,travel:arc,phase:t/n,mode:stations[i].mode,accent,index:i,p};
}
export function sumRoute(rects,viewport,offset=0){return rects.reduce((n,r)=>n+routeProgress(r.top,r.height,viewport,offset),0)}
export function basis(look,roll=0){const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const f=norm(look),r=norm(cross([0,1,0],f)),u=cross(f,r),c=Math.cos(roll),s=Math.sin(roll);return {forward:f,right:r.map((v,i)=>v*c+u[i]*s),up:u.map((v,i)=>v*c-r[i]*s)}}
export function rayAt(x,y,aspect,b,fov=.82){const a=(x*2-1)*aspect*fov,c=(1-y*2)*fov;const v=b.forward.map((v,i)=>v+b.right[i]*a+b.up[i]*c),d=Math.hypot(...v);return v.map(x=>x/d)}
export function worldAnchor(x,y,aspect,pose,depth=3){const b=basis(pose.look,pose.roll),r=rayAt(x,y,aspect,b);return pose.position.map((v,i)=>v+r[i]*depth)}
export function projectAnchor(point,aspect,pose,fov=.82){const b=basis(pose.look,pose.roll),d=point.map((v,i)=>v-pose.position[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),z=dot(d,b.forward);if(z<=.001)return null;return [(.5+dot(d,b.right)/(z*fov*aspect*2)),(.5-dot(d,b.up)/(z*fov*2))]}

// Physical destinations persist in the mathematical volume, including during approach.
// Adjacent anchor weights meet exactly at station boundaries.
export function materialAnchors(progress){
 const t=clamp(progress,0,stations.length),i=Math.min(stations.length-1,Math.floor(t)),p=t-i,q=ease(p);
 const before=i?stations[i-1].way:[0,0,0],after=stations[i].way;
 return [{point:[before[0],before[1],before[2]+3.8],weight:1-q},{point:[after[0],after[1],after[2]+3.8],weight:q}];
}
// Resolve smoothly before the product area is centered. Keep the readable surfaces intact.
export function materialState(top,bottom,viewport){
 const span=Math.max(1,Math.min(viewport*.68,(bottom-top)*.58));
 const arrive=ease((viewport-top)/span),depart=ease((bottom-viewport*.12)/Math.max(1,viewport*.5));
 const assembly=arrive*depart,focus=ease((viewport*.47-top)/Math.max(1,viewport*.14))*ease((bottom-viewport*.47)/Math.max(1,viewport*.14));
 return {assembly,focus,fracture:1-assembly,spread:1-arrive};
}
