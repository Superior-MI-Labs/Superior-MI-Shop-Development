// Scroll-sampled four-dimensional projections and bounded optical choreography.
// No DOM, canvas loop or commerce dependency.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const vertices=Object.freeze(Array.from({length:16},(_,i)=>Object.freeze([0,1,2,3].map(b=>(i&(1<<b))?1:-1))));
export const edges=Object.freeze(vertices.flatMap((_,i)=>[0,1,2,3].filter(b=>!(i&(1<<b))).map(b=>Object.freeze([i,i^(1<<b)]))));
export function rotate4(v,a,b,angle){const p=v.slice(),c=Math.cos(angle),s=Math.sin(angle);p[a]=v[a]*c-v[b]*s;p[b]=v[a]*s+v[b]*c;return p}
export function project4(v,phase=0){
 let q=rotate4(v,0,3,.42+phase*2.1);q=rotate4(q,1,3,.25+phase*1.35);q=rotate4(q,0,2,.56+phase*.75);
 const d=3.8/(4.8-q[3]);const xyz=q.slice(0,3).map(n=>n*d);const f=4/(5.2-xyz[2]);return [xyz[0]*f,xyz[1]*f,xyz[2]];
}
export function passageState(p,compact=false){p=clamp(p);const bloom=Math.sin(Math.PI*p)**2;const k=compact?.65:1;return {bloom,zoom:.62+1.5*bloom*k,turn:(p-.5)*110*k,fade:.12+.78*bloom,split:9*bloom*k,shift:(p-.5)*80*k}}
export function foldOffset(p,side=1,compact=false,kind='feature'){
 p=clamp(p);const envelope=p<.38?1-smooth(p/.38):p>.62?smooth((p-.62)/.38):0;
 const k=(compact?.2:1)*(kind==='card'?.35:1);const q=project4([side*.8,side*.32,-.2,1],p);
 return {x:q[0]*36*envelope*k,y:q[1]*28*envelope*k,z:q[2]*85*envelope*k,rx:q[1]*6*envelope*k,ry:q[0]*10*envelope*k,rz:Math.sin(p*6.28)*3*envelope*k,scale:1+q[2]*.035*envelope*k};
}
const pt=(x,y)=>x.toFixed(2)+' '+y.toFixed(2);
export function geometry(mode,p){
 p=clamp(p);const a=passageState(p),segments=[];
 if(mode==='fold'){
  const q=vertices.map(v=>project4(v,p)).map(v=>[400+v[0]*133,210+v[1]*133]);for(const [i,j] of edges)segments.push('M'+pt(...q[i])+'L'+pt(...q[j]));
 }else if(mode==='mirror'){
  // Mirrored recursive diamond facets; decreasing scale gives an infinity-glass impression.
  for(let n=0;n<8;n++){const r=165*Math.pow(.72,n);const theta=(p-.5)*1.2+n*.12;const points=Array.from({length:4},(_,i)=>{const t=theta+i*Math.PI/2;return [400+Math.cos(t)*r*1.32,210+Math.sin(t)*r]});segments.push('M'+points.map(q=>pt(...q)).join('L')+'Z');for(const q of points)segments.push('M'+pt(...q)+'L'+pt(800-q[0],420-q[1]))}
 }else{
  // A nested spiral of elliptical orbits; geometry changes only with scroll.
  for(let n=0;n<12;n++){const r=24+n*15,tilt=.4+Math.sin(p*3+n*.19)*.45,theta=p*2.5+n*.13;const points=Array.from({length:33},(_,i)=>{const t=i/32*Math.PI*2;const x=Math.cos(t)*r*1.45,y=Math.sin(t)*r*tilt;return [400+x*Math.cos(theta)-y*Math.sin(theta),210+x*Math.sin(theta)+y*Math.cos(theta)]});segments.push('M'+points.map(q=>pt(...q)).join('L')+'Z')}
 }
 return segments.join(' ');
}
