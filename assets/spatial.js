// One coordinate contract for mathematical contours, particle trails and glass anchors.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const DEPTHS=Object.freeze([.12,.5,.88]);
export function travelCamera(p,mode='fold',compact=false){
 p=clamp(p);const energy=Math.sin(Math.PI*p)**2, k=compact?.45:1;
 const side=mode==='mirror'?-1:1;
 // The envelope and its derivative vanish at each arrival: no camera discontinuity.
 const x=side*Math.sin(2*Math.PI*p)*energy*.25*k;
 const y=(mode==='orbit'?Math.cos(2*Math.PI*p):Math.sin(Math.PI*p+.5))*energy*.13*k;
 const z=energy*(mode==='fold'?1.45:mode==='mirror'?1.04:1.3)*k;
 const roll=side*Math.sin(2*Math.PI*p)*energy*(mode==='orbit'?.23:.14)*k;
 return {x,y,z,roll,energy};
}
export function cameraMatrix(camera,w,h,depth=.5){
 const scale=1+camera.z*(.55+.7*depth),angle=camera.roll*(.7+depth*.6);
 const a=Math.cos(angle)*scale,b=Math.sin(angle)*scale,c=-b,d=a;
 const cx=w*(.5+camera.x*(.6+depth*.8)),cy=h*(.5+camera.y*(.6+depth*.8));
 return {a,b,c,d,e:w/2-a*cx-c*cy,f:h/2-b*cx-d*cy,scale,angle};
}
export function worldToScreen(m,x,y){return {x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f}}
export function screenToWorld(m,x,y){const dx=x-m.e,dy=y-m.f,det=m.a*m.d-m.b*m.c;return {x:(m.d*dx-m.c*dy)/det,y:(-m.b*dx+m.a*dy)/det}}
export function worldVector(m,x,y){const det=m.a*m.d-m.b*m.c;return {x:(m.d*x-m.c*y)/det,y:(-m.b*x+m.a*y)/det}}
export function anchorPose(m,x,y,w,h,amount=1){
 const q=worldToScreen(m,x,y);
 return {x:Math.max(-w*.18,Math.min(w*.18,(q.x-x)*amount)),y:Math.max(-h*.13,Math.min(h*.13,(q.y-y)*amount)),scale:1+(m.scale-1)*.12*amount,angle:m.angle*180/Math.PI*.24*amount};
}
// Sticky viewport occupies the passage; its actual travel interval is the overflow distance.
export function routePhase(top,height,viewport,offset=90){
 return smooth((offset-top)/Math.max(1,height-Math.max(1,viewport-offset-24)));
}
