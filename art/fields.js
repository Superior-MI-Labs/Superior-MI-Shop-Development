// Actual numerical fields, generated locally; no external assets.
// Lorenz x'=10(y-x), y'=x(28-z)-y, z'=xy-8z/3. RK4 integration.
export function lorenzStep(p,h=.008){const d=([x,y,z])=>[10*(y-x),x*(28-z)-y,x*y-8*z/3],add=(a,b,s)=>a.map((v,i)=>v+b[i]*s),a=d(p),b=d(add(p,a,h/2)),c=d(add(p,b,h/2)),e=d(add(p,c,h));return p.map((v,i)=>v+h*(a[i]+2*b[i]+2*c[i]+e[i])/6)}
export function lorenzVolume(n=48,steps=24000){const grid=new Uint8Array(n*n*n);let p=[.1,0,0];for(let i=0;i<steps+1500;i++){p=lorenzStep(p);if(i<1500)continue;const xyz=[p[0]/48+.5,p[1]/60+.5,p[2]/58];const [x,y,z]=xyz.map(v=>Math.round(v*(n-1)));if(x<1||y<1||z<1||x>=n-1||y>=n-1||z>=n-1)continue;for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const k=(z+dz)*n*n+(y+dy)*n+x+dx,inc=dx===0&&dy===0&&dz===0?38:9;grid[k]=Math.min(255,grid[k]+inc)}}return grid}
const clamp=x=>Math.max(0,Math.min(1,x));
// Gray–Scott reaction diffusion, periodic domain, explicit Euler with 9-point Laplacian.
export function reactionField(w=96,h=64){const n=w*h,a=new Float32Array(n).fill(1),b=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,ring=Math.abs(Math.hypot(x-w*.5,y-h*.5)-h*.23),seed=(Math.sin(x*.71+y*1.31)*Math.sin(y*.9-x*.37));if(ring<2.1||seed>.94){a[i]=.48;b[i]=.28}}return {w,h,a,b,na:new Float32Array(n),nb:new Float32Array(n),pixels:new Uint8Array(n)}}
export function reactionStep(f,iterations=1){const {w,h}=f;for(let iter=0;iter<iterations;iter++){const {a,b,na,nb}=f;for(let y=0;y<h;y++){const ym=(y+h-1)%h,yp=(y+1)%h;for(let x=0;x<w;x++){const xm=(x+w-1)%w,xp=(x+1)%w,i=y*w+x;
 const lap=v=>-v[i]+.2*(v[y*w+xm]+v[y*w+xp]+v[ym*w+x]+v[yp*w+x])+.05*(v[ym*w+xm]+v[ym*w+xp]+v[yp*w+xm]+v[yp*w+xp]);
 const A=a[i],B=b[i],r=A*B*B;na[i]=clamp(A+lap(a)*.95-r+.0367*(1-A));nb[i]=clamp(B+lap(b)*.48+r-(.0367+.0649)*B);
 }}f.a=na;f.b=nb;f.na=a;f.nb=b}return f}
export function seedReaction(f,u,v){const cx=Math.floor(((u%1+1)%1)*f.w),cy=Math.floor(((v%1+1)%1)*f.h);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const i=((cy+dy+f.h)%f.h)*f.w+(cx+dx+f.w)%f.w;f.a[i]=.5;f.b[i]=.3}}
export function reactionPixels(f){for(let i=0;i<f.b.length;i++)f.pixels[i]=Math.round(clamp(f.b[i]*2.4)*255);return f.pixels}
