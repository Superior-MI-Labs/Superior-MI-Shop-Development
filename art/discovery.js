// Three persistent local-chart anchors per domain. Projection and picking share
// the exact screen coordinates supplied to the optical renderer.
// Roots of two shared implicit carrier fields, on a fixed local chart plane.
import {domainIndex,availableConnections,MAX_NESTING} from './explore.js';
import {acts,score} from './score.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rotate=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
export const ANCHOR_COUNT=3;
export const CHART_Z=.32;
export const carrierPhase=index=>index*.61;
// The same equations are evaluated by the shader. Roots F=G=0 are entrances.
export function carrierAt(x,y,phase){
 return [Math.sin((x-.07*Math.sin(3.1*y+phase))*Math.PI/.65),y-.34-.12*Math.cos(4*x+phase)+.04*Math.sin(3*y+phase)];
}
export function chartAnchors(index){
 const phase=carrierPhase(index);
 return Array.from({length:ANCHOR_COUNT},(_,i)=>{
  const center=(i-1)*.65;let x=center,y=.34;
  // A contraction iteration solves the coupled equations around each distinct root.
  for(let j=0;j<24;j++){x=center+.07*Math.sin(3.1*y+phase);y=.34+.12*Math.cos(4*x+phase)-.04*Math.sin(3*y+phase)}
  return {choice:i,point:[x,y,CHART_Z],radius:.12+.015*Math.cos(phase+i)};
 });
}
// Inverse of projectAnchor on the carrier plane. Ray transformed back into chart space.
export function screenToChart(focus,pose){
 if(!focus?.every(Number.isFinite))return null;
 const scale=Math.exp(-pose.depth*.48);
 const inverse=(v)=>{let [x,y,z]=v;[x,y]=rotate(x,y,pose.twist*.32);[y,z]=rotate(y,z,pose.pitch);[x,z]=rotate(x,z,pose.yaw);return [x,y,z]};
 const o=inverse([0,0,-1/.36]),v=inverse([focus[0]*scale*.36,focus[1]*scale*.36,1]);
 o[0]+=pose.x;o[1]+=pose.y;o[2]+=pose.travel*.13;
 if(Math.abs(v[2])<.001)return null;
 const t=(CHART_Z-o[2])/v[2];
 if(t<=0||t>40)return null;
 const p=[o[0]+v[0]*t,o[1]+v[1]*t];
 return p.every(Number.isFinite)?p:null;
}
export function projectAnchor(anchor,pose,aspect){
 // Invert the local planar scale/offset, then approximate perspective under orbit.
 const scale=Math.exp(-pose.depth*.48);
 let [x,y,z]=[anchor.point[0]-pose.x,anchor.point[1]-pose.y,anchor.point[2]-pose.travel*.13];
 [x,z]=rotate(x,z,-pose.yaw);[y,z]=rotate(y,z,-pose.pitch);
 const perspective=1+z*.36;
 if(perspective<.30)return null;
 [x,y]=rotate(x,y,-pose.twist*.32);
 x/=scale*perspective;y/=scale*perspective;
 const radius=clamp(anchor.radius/(Math.sqrt(scale)*perspective),.075,.24);
 if(Math.abs(x)>aspect+radius||Math.abs(y)>1+radius)return null;
 return {choice:anchor.choice,x,y,radius};
}
export function landmarks(local,aspect,enabled=true){
 if(!enabled||!local.active||local.stack.length>=MAX_NESTING||local.fieldTransition)return [];
 const edges=availableConnections(local);
 return chartAnchors(domainIndex(local)).map(a=>projectAnchor(a,local.pose,aspect)).filter(Boolean).map(a=>({...a,to:edges[a.choice][0],label:edges[a.choice][1]}));
}
// During the journey, entrances are subtle and fade around domain boundaries.
// The active exploration chart and the journey preview share projection and picking.
export function journeyLandmarks(local,progress,aspect,enabled=true){
 if(!enabled||local.active||local.fieldTransition)return [];
 const t=clamp(progress,0,1),k=t*(acts.length-1),i=score(t).index;
 const a=clamp((.5-Math.abs(k-i))/.18,0,1),opacity=a*a*(3-2*a);
 if(opacity<.02)return [];
 const preview={...local,active:true,anchor:t,domain:-1,stack:[]};
 return landmarks(preview,aspect,true).map(p=>({...p,journey:true,opacity}));
}
export function pick(points,focus,margin=1){
 if(!focus||!focus.every(Number.isFinite))return null;
 let best=null,dist=Infinity;
 for(const a of points){if(a.journey&&a.opacity<.35)continue;const d=Math.hypot(focus[0]-a.x,focus[1]-a.y)/a.radius;if(d<=margin&&d<dist){best=a;dist=d}}
 return best;
}
export function packLandmarks(points,focus){
 const data=new Float32Array(ANCHOR_COUNT*4);
 for(const a of points){const d=focus?Math.hypot(focus[0]-a.x,focus[1]-a.y):100;const proximity=clamp(1-d/(a.radius*3.1),0,1);data.set([a.x,a.y,a.radius, a.journey?(a.opacity??1)*(.045+.72*proximity*proximity):.28+.72*proximity*proximity],a.choice*4)}
 return data;
}
