export const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>t===0?a:t===1?b:a+(b-a)*t;
// fluid, lens, mirrors, complex fractal, higher-dimensional lattice
export const acts=[
 ['A sea before time','Harmonic currents',[1,0,0,0,0],[.18,.77,.98],0,0,3],
 ['The event horizon','Light bends around absence',[.65,1,0,0,0],[.38,.65,1],1,0,3],
 ['Beyond the fold','Inversion and refraction',[.9,.7,.35,0,0],[.36,.85,.91],-.8,0,4],
 ['Cathedral of mirrors','Recursive crystalline space',[.4,0,1,0,.4],[.53,.87,.92],0,0,4],
 ['The infinite descent','Mandelbrot magnification',[.22,0,.12,1,0],[.46,.62,1],0,5.5,4],
 ['The other self','Julia transformation',[.35,0,.4,1,.1],[.74,.44,.94],0,1.2,5],
 ['Impossible architecture','Four-, five- and six-dimensional slices',[.35,0,.45,.12,1],[.36,.89,.78],0,0,6],
 ['The living lattice','Interference and information',[.8,0,.4,0,.8],[.95,.65,.36],0,0,5],
 ['Return to the current','Dissolution',[1,0,0,0,0],[.18,.77,.98],0,0,3]
];
export function score(t){t=clamp(t);const k=t*(acts.length-1),i=Math.min(acts.length-2,Math.floor(k)),p=smooth(k-i),a=acts[i],b=acts[i+1],u=t*Math.PI*2;return {t,index:Math.round(k),weights:a[2].map((v,j)=>mix(v,b[2][j],p)),color:a[3].map((v,j)=>mix(v,b[3][j],p)),bend:mix(a[4],b[4],p),zoom:mix(a[5],b[5],p),dimension:mix(a[6],b[6],p),julia:smooth((t-.51)/.12)*(1-smooth((t-.68)/.14)),camera:[Math.sin(u)*.56+Math.sin(u*3)*.16,Math.sin(u*2)*.32,Math.sin(u)*.4],roll:Math.sin(u*2)*.20}}
export const step=(a,b,dt)=>a+(b-a)*(1-Math.exp(-Math.max(0,dt)*9));
export const advance=(t,dt)=>((t+Math.max(0,dt)/150)%1+1)%1;
