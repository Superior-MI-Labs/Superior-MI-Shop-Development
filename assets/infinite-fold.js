// Infinite Fold: one sampled scalar field supplies both isolines and swimmer tangents.
// The quadratic complex recurrence is real mathematics; the optical treatment is artistic.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
export function parameters(t){
 t=clamp(t);const morph=smooth((t-.25)/.40),orbit=smooth((t-.68)/.26);
 // Mandelbrot seahorse valley -> Julia family -> an orbital scalar blend.
 const zoom=Math.exp(Math.sin(Math.PI*t)*2.7);
 return {cx:mix(-.743643887,.02,morph),cy:mix(.131825904,0,morph),span:1.85/zoom+orbit*.9,morph,orbit,cr:-.745+.16*Math.sin(t*Math.PI*2),ci:.113+.19*Math.sin(t*Math.PI*3),rotation:t*Math.PI*.8,mirror:smooth((t-.28)/.14)*(1-smooth((t-.62)/.15))};
}
function recurrence(zx,zy,cx,cy,iterations){
 let trap=10,escaped=iterations;
 for(let i=0;i<iterations;i++){const nx=zx*zx-zy*zy+cx;zy=2*zx*zy+cy;zx=nx;const r2=zx*zx+zy*zy;trap=Math.min(trap,Math.abs(Math.sqrt(r2)-.7));if(r2>64){escaped=i+1-Math.log2(Math.log(Math.sqrt(r2)));break}}
 return clamp(clamp(escaped/iterations)*.84+.16*Math.exp(-trap*8));
}
export function escapeValue(x,y,p,iterations=36){
 const co=Math.cos(p.rotation),si=Math.sin(p.rotation),u=x*co-y*si,v=x*si+y*co;
 const folded=mix(v,Math.sqrt(v*v+.0009)-.03,p.mirror*.8);
 // Blend two actual recurrences rather than interpolating their initial conditions into a flat basin.
 const mandelbrot=recurrence(0,0,-.743643887+u*p.span,.131825904+folded*p.span,iterations);
 const julia=recurrence(u*Math.max(.85,p.span),folded*Math.max(.85,p.span),p.cr,p.ci,iterations);
 const ring=.5+.5*Math.cos(Math.hypot(u,v)*16-2.4*Math.atan2(v,u));
 return mix(mix(mandelbrot,julia,p.morph),ring,p.orbit*.82);
}
export function buildField(t,cols=88,rows=52,aspect=1.6){
 const p=parameters(t),values=new Float32Array((cols+1)*(rows+1));
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const x=(i/cols*2-1)*aspect,y=j/rows*2-1;values[j*(cols+1)+i]=escapeValue(x,y,p)}
 // Normalize the sampled dynamic range; this preserves contour ordering in low-contrast zoom states.
 let lo=Infinity,hi=-Infinity;for(const v of values){lo=Math.min(lo,v);hi=Math.max(hi,v)}
 const span=hi-lo;if(span>1e-8)for(let k=0;k<values.length;k++)values[k]=clamp((values[k]-lo)/span);
 return {cols,rows,aspect,values};
}
export function sample(field,u,v){const {cols,rows,values}=field;const x=clamp(u)*cols,y=clamp(v)*rows,i=Math.min(cols-1,Math.floor(x)),j=Math.min(rows-1,Math.floor(y)),a=x-i,b=y-j,k=j*(cols+1)+i;
 return mix(mix(values[k],values[k+1],a),mix(values[k+cols+1],values[k+cols+2],a),b)}
export function tangent(field,u,v){if(u<=0||u>=1||v<=0||v>=1)return {vx:0,vy:0,strength:0};const dx=(sample(field,u+1/field.cols,v)-sample(field,u-1/field.cols,v))*field.cols/field.aspect,dy=(sample(field,u,v+1/field.rows)-sample(field,u,v-1/field.rows))*field.rows;const d=Math.hypot(dx,dy);if(d<1e-7)return {vx:0,vy:0,strength:0};return {vx:-dy/d,vy:dx/d,strength:clamp(d*.35)}}
// Marching squares, with saddle cases resolved by the sampled cell center.
export function contours(field,levels=[.10,.18,.26,.36,.48,.60,.72,.84,.93]){
 const {cols,rows,values}=field;return levels.map(level=>{const segments=[];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i,v=[values[k],values[k+1],values[k+cols+2],values[k+cols+1]],q=[[i/cols,j/rows],[(i+1)/cols,j/rows],[(i+1)/cols,(j+1)/rows],[i/cols,(j+1)/rows]],cross=[];
 for(let e=0;e<4;e++){const n=(e+1)%4;if((v[e]>=level)===(v[n]>=level))continue;const t=(level-v[e])/(v[n]-v[e]);cross.push({e,p:[mix(q[e][0],q[n][0],t),mix(q[e][1],q[n][1],t)]})}
 if(cross.length===2)segments.push([cross[0].p,cross[1].p]);else if(cross.length===4){const center=v.reduce((a,b)=>a+b,0)/4;if((center>=level)===(v[0]>=level)){segments.push([cross[0].p,cross[1].p],[cross[2].p,cross[3].p])}else segments.push([cross[0].p,cross[3].p],[cross[1].p,cross[2].p])}}
 return {level,segments}})
}
export function fieldMix(tangent,organic,weight,direction=1){const w=clamp(weight)*tangent.strength;return {vx:mix(organic.vx,tangent.vx*direction,w),vy:mix(organic.vy,tangent.vy*direction,w)}}

// Travel phase advances only through the transition intervals, not through product chambers.
export function journeyPhase(passages,focus){return passages.length?passages.reduce((sum,r)=>sum+smooth((focus-r.top)/Math.max(1,r.height)),0)/passages.length:0}
