// Three persistent local-chart anchors per domain. Projection and picking share
// the exact screen coordinates supplied to the optical renderer.
// These are navigable artistic landmarks, not intersections of implicit surfaces.
import {domainIndex,availableConnections,MAX_NESTING} from './explore.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rotate=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
export const ANCHOR_COUNT=3;
export function chartAnchors(index){
 const phase=index*.61;
 return Array.from({length:ANCHOR_COUNT},(_,i)=>{
  const x=[-.68,0,.68][i]+.055*Math.sin(phase+i*2);
  const y=[.27,.55,.24][i]+.045*Math.cos(phase+i*1.7);
  return {choice:i,point:[x,y,.28+.12*Math.sin(phase+i*1.9)],radius:.12+.02*Math.cos(phase+i)};
 });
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
export function pick(points,focus,margin=1){
 if(!focus||!focus.every(Number.isFinite))return null;
 let best=null,dist=Infinity;
 for(const a of points){const d=Math.hypot(focus[0]-a.x,focus[1]-a.y)/a.radius;if(d<=margin&&d<dist){best=a;dist=d}}
 return best;
}
export function packLandmarks(points,focus){
 const data=new Float32Array(ANCHOR_COUNT*4);
 for(const a of points){const d=focus?Math.hypot(focus[0]-a.x,focus[1]-a.y):100;const proximity=clamp(1-d/(a.radius*3.1),0,1);data.set([a.x,a.y,a.radius, .28+.72*proximity*proximity],a.choice*4)}
 return data;
}
