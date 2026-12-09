// Local exploration is independent of the authored score. Camera transforms are bounded,
// reversible, and use viewport-height units. No movement is replaced or duplicated.
import {acts,score} from './score.js';
const bound=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=(v,d=0)=>Number.isFinite(v)?v:d;
export const MAX_NESTING=4,MAX_DEPTH=5.4;
export const neutral=()=>({depth:0,x:0,y:0,yaw:0,pitch:0,travel:0,detail:0,twist:0});
export const regions=[
 ['Surface current','The braided stream','The silent interior'],
 ['Photon ring','The stretched horizon','The inverted well'],
 ['Refracted passage','The reverse surface','The hidden throat'],
 ['Mirror corridor','Prismatic intersections','Recursive chamber'],
 ['Seahorse valley','The recursive boundary','Fractal filigree'],
 ['Julia petals','The interior orbit','The branching fold'],
 ['The hypercube','Nested dimensional cells','The rotating lattice'],
 ['Signal pathways','Harmonic intersections','The crystalline core'],
 ['The open sea','Luminous wake','Quiet infinity'],
 ['Butterfly wings','The chaotic orbit','The convergence'],
 ['Gyroid membrane','Interconnected passages','The porous interior'],
 ['Linked fibers','Toroidal corridors','The stereographic core'],
 ['Growing boundaries','Branching colonies','The chemical interior'],
 ['Fractal horizon','The recursive surface','The miniature abyss'],
 ['Fivefold order','Quasiperiodic paths','The crystalline intersection'],
 ['The convergence','Nested harmonics','The inner synthesis'],
 ['Dissolving current','The return','The origin']
];
// Three local compositions per movement. Profile parameters adjust the same field,
// rather than selecting a new shader. depth, yaw, pitch, travel, detail, twist.
const profiles=[
 [[.28,0,0,.2,.16,0],[.95,.24,.18,1.3,.45,.2],[1.65,-.2,.35,2.4,.7,-.25]],
 [[.2,0,0,.3,.18,0],[.85,.3,.1,1.5,.45,.3],[1.55,-.35,.3,2.6,.65,-.4]],
 [[.3,.1,0,.25,.2,0],[.8,-.3,.2,-1.2,.45,-.25],[1.7,.25,-.3,2.5,.7,.4]],
 [[.35,0,.1,.25,.15,0],[.8,.45,.28,1.4,.65,.2],[1.65,-.45,-.25,2.7,.85,-.3]],
 [[.2,0,0,0,.3,0],[.85,.1,.1,.2,.6,.15],[1.8,-.15,.05,.45,.95,-.25]],
 [[.3,0,0,0,.25,0],[1.1,.18,.24,.8,.55,.25],[1.85,-.24,.28,1.4,.85,-.35]],
 [[.3,.12,.18,.3,.3,0],[.85,.55,.32,1.6,.65,.35],[1.5,-.6,-.25,2.3,.9,-.45]],
 [[.3,0,.12,.3,.2,0],[.9,.3,-.25,1.5,.55,.25],[1.6,-.3,.3,2.4,.8,-.2]],
 [[.25,0,0,.2,.12,0],[.9,.3,.1,1.2,.4,.25],[1.5,-.2,.3,2.2,.6,-.2]],
 [[.2,0,0,0,.25,0],[.65,.65,.22,.3,.5,.15],[1.2,-.5,-.3,.65,.75,-.35]],
 [[.3,0,.15,.5,.25,0],[.85,.5,.3,1.4,.55,.2],[1.5,-.45,.32,2.5,.8,-.25]],
 [[.25,.1,0,.3,.25,0],[.8,.55,.28,1.35,.55,.3],[1.4,-.5,.3,2.25,.85,-.3]],
 [[.25,0,0,.15,.25,0],[.9,.18,.22,.7,.6,.2],[1.5,-.2,.3,1.4,.9,-.25]],
 [[.12,.12,.1,0,.25,0],[.65,.55,.28,.35,.55,.2],[1.3,-.5,.25,.65,.9,-.35]],
 [[.3,0,.1,.2,.25,0],[.85,.4,.2,1.1,.55,.25],[1.6,-.4,.25,2.4,.85,-.35]],
 [[.25,.1,.1,.25,.3,0],[.9,.5,.3,1.5,.65,.35],[1.5,-.5,.3,2.3,.9,-.4]],
 [[.25,0,0,.2,.15,0],[.8,.25,.15,1.2,.4,.2],[1.45,-.2,.25,2.2,.65,-.25]]
];
// Connections are authored by mathematical affinity, not separate scenes.
// Each row contains [destination movement index, relationship].
export const connections=[
 [[9,'Follow the chaotic current'],[10,'Enter the fluid membrane'],[1,'Follow the gravitational fold']],
 [[2,'Cross the horizon'],[4,'Follow the recursive boundary'],[11,'Enter the toroidal throat']],
 [[3,'Enter the refracted mirror'],[11,'Follow the inverted fibers'],[6,'Cross the dimensional fold']],
 [[4,'Follow the recursive reflection'],[6,'Enter the hypercube'],[14,'Discover quasiperiodic order']],
 [[5,'Follow a complex orbit'],[13,'Enter volumetric recursion'],[3,'Return through a mirror']],
 [[6,'Crystallize the Julia orbit'],[13,'Descend into a volumetric fractal'],[12,'Follow the growing branches']],
 [[11,'Unfold the interlocking fibers'],[14,'Enter fivefold order'],[3,'Follow the recursive mirror']],
 [[12,'Follow self-organizing signals'],[10,'Enter a continuous membrane'],[14,'Discover hidden order']],
 [[0,'Follow the original current'],[9,'Find the chaotic orbit'],[1,'Enter the gravitational well']],
 [[10,'Follow the chaotic membrane'],[11,'Follow the orbital fibers'],[12,'Enter the growing field']],
 [[11,'Follow the intertwined channels'],[12,'Seed a living membrane'],[13,'Descend into recursive matter']],
 [[10,'Unfold the toroidal surface'],[6,'Cross into higher dimensions'],[14,'Enter a quasiperiodic weave']],
 [[13,'Crystallize the growing pattern'],[10,'Follow the organic membrane'],[7,'Follow the signal network']],
 [[4,'Follow the complex-plane boundary'],[5,'Discover the Julia interior'],[14,'Enter crystalline order']],
 [[6,'Fold order into higher dimensions'],[11,'Follow the linked geometry'],[15,'Enter the synthesis']],
 [[13,'Explore recursive matter'],[12,'Explore living geometry'],[0,'Dissolve into current']],
 [[0,'Return to harmonic flow'],[1,'Reenter the horizon'],[9,'Follow a new chaotic orbit']]
];
export function createExplore(){return {active:false,anchor:0,region:-1,goal:neutral(),pose:neutral(),stack:[],domain:-1,fieldPose:null,fieldTransition:null,fieldKey:-1,portalFocus:[0,0],portalEnvelope:0}}
export function domainIndex(s){return s.domain>=0?s.domain:score(s.anchor).index}
export function availableConnections(s){return connections[domainIndex(s)]??[]}
export function directionalConnection(focus=[0,0]){const x=finite(focus[0]),y=finite(focus[1]);return x<-.22?0:x>.22?2:y>.25?2:1}
function snapshot(s){return {goal:{...s.goal},domain:s.domain,region:s.region,focus:[...s.portalFocus]}}
function setDomain(s,domain,focus=[0,0]){s.domain=domain;s.portalFocus=[bound(finite(focus[0]),-2.5,2.5),bound(finite(focus[1]),-1,1)]}
export function followConnection(s,choice,focus=[0,0]){
 if(!s.active||s.stack.length>=MAX_NESTING)return false;
 const edge=availableConnections(s)[choice];if(!edge)return false;
 s.stack.push(snapshot(s));setDomain(s,edge[0],focus);s.region=-1;
 // Enter a fresh local coordinate chart at a small scale instead of exhausting zoom budget.
 const old=s.goal;s.goal={...neutral(),depth:.55,x:bound(finite(focus[0])*.16,-.45,.45),y:bound(finite(focus[1])*.16,-.45,.45),yaw:old.yaw*.25,pitch:old.pitch*.25,detail:.5,twist:bound(old.twist*.35+.2,-1,1)};
 return true;
}
const blend=(a,b,k)=>k===0?a:k===1?b:a+(b-a)*k;
function blendScore(a,b,k){const out={...b};for(const key of ['phase','bend','zoom','dimension','julia','roll'])out[key]=blend(a[key],b[key],k);for(const key of ['weights','extra','color','camera'])out[key]=a[key].map((v,i)=>blend(v,b[key][i],k));return out}
export function renderScore(s,base,dt,immediate=false){
 const key=s.active?s.domain:-1,dest=key>=0?score(key/(acts.length-1)):base;
 if(key!==s.fieldKey){s.fieldTransition={from:s.fieldPose??base,elapsed:0};s.fieldKey=key}
 if(!s.fieldTransition){s.fieldPose=key>=0?dest:null;s.portalEnvelope=0;return dest}
 const tr=s.fieldTransition;tr.elapsed=immediate?1.5:Math.min(1.5,tr.elapsed+bound(finite(dt),0,.1));const p=tr.elapsed/1.5,k=p*p*(3-2*p);
 s.portalEnvelope=Math.sin(Math.PI*p);const result=blendScore(tr.from,dest,k);s.fieldPose=result;
 if(p>=1){s.fieldTransition=null;s.portalEnvelope=0;if(key<0)s.fieldPose=null}
 return result;
}
export function portalUniform(s){return [...s.portalFocus,s.portalEnvelope,s.fieldTransition?1:0]}

export function enter(s,anchor){s.active=true;s.anchor=bound(finite(anchor),0,1);s.region=-1;s.goal=neutral();s.stack=[];setDomain(s,-1)}
export function exit(s){s.active=false;s.goal=neutral();s.stack=[];s.region=-1;setDomain(s,-1,s.portalFocus)}
export function reset(s){s.goal=neutral();s.stack=[];s.region=-1;setDomain(s,-1,s.portalFocus)}
export function preset(s,index,region){const p=profiles[index]?.[region];if(!s.active||!p)return false;s.region=region;const [depth,yaw,pitch,travel,detail,twist]=p;s.goal={...neutral(),depth,yaw,pitch,travel,detail,twist};return true}
export function zoom(s,delta,focus=[0,0]){if(!s.active)return;const old=s.goal.depth,next=bound(old+finite(delta),-0.8,MAX_DEPTH);const a=Math.exp(-old*.48),b=Math.exp(-next*.48);s.goal.x=bound(s.goal.x+finite(focus[0])*(a-b),-3,3);s.goal.y=bound(s.goal.y+finite(focus[1])*(a-b),-3,3);s.goal.depth=next}
export function orbit(s,dx,dy){if(!s.active)return;s.goal.yaw=bound(s.goal.yaw+finite(dx),-2.8,2.8);s.goal.pitch=bound(s.goal.pitch+finite(dy),-1.1,1.1)}
export function pan(s,dx,dy){if(!s.active)return;const scale=Math.exp(-s.goal.depth*.48);s.goal.x=bound(s.goal.x+finite(dx)*scale,-3,3);s.goal.y=bound(s.goal.y+finite(dy)*scale,-3,3)}
export function travel(s,d){if(s.active)s.goal.travel=bound(s.goal.travel+finite(d),-4,4)}
export function dive(s,focus=[0,0]){if(!s.active||s.stack.length>=MAX_NESTING||s.goal.depth>=MAX_DEPTH-.25)return false;s.stack.push(snapshot(s));zoom(s,1.12,focus);s.goal.travel=bound(s.goal.travel+.48,-4,4);s.goal.detail=bound(s.goal.detail+.2,0,1);s.goal.twist=bound(s.goal.twist+.22,-1,1);return true}
export function ascend(s){if(!s.active||!s.stack.length)return false;const saved=s.stack.pop();s.goal=saved.goal;s.region=saved.region;setDomain(s,saved.domain,saved.focus);return true}
export function driftPose(p,t){t=finite(t);return {...p,x:bound(p.x+Math.sin(t*.23)*.11,-3,3),y:bound(p.y+(1-Math.cos(t*.19))*.07,-3,3),yaw:bound(p.yaw+Math.sin(t*.17)*.21,-2.8,2.8),pitch:bound(p.pitch+Math.sin(t*.13)*.11,-1.1,1.1),travel:bound(p.travel+Math.sin(t*.12)*.7,-4,4),depth:bound(p.depth+(1-Math.cos(t*.15))*.22,-.8,MAX_DEPTH)}}
export function updateExplore(s,dt,immediate=false,driftTime=null){const k=immediate?1:1-Math.exp(-bound(finite(dt),0,.1)*7),goal=driftTime===null?s.goal:driftPose(s.goal,driftTime);for(const name of Object.keys(s.pose)){s.pose[name]+=(goal[name]-s.pose[name])*k;if(Math.abs(s.pose[name]-goal[name])<1e-5)s.pose[name]=goal[name]}return s.pose}
export function uniforms(s){const p=s.pose;return {view:[p.x,p.y,p.depth,p.travel],rotation:[p.yaw,p.pitch,p.twist,p.detail]}}
export function canDive(s){return s.active&&s.stack.length<MAX_NESTING&&s.goal.depth<MAX_DEPTH-.25}

// An authored traversal is a finite simple path in the same graph. The route cursor
// is separate from the user's nested exploration stack, so it cannot exhaust it.
export function validateTraversal(start,domains){
 if(!Number.isInteger(start)||!connections[start]||!Array.isArray(domains)||!domains.length||domains.length>=connections.length)return false;
 const seen=new Set([start]);let from=start;
 for(const to of domains){if(!Number.isInteger(to)||seen.has(to)||!connections[from]?.some(([j])=>j===to))return false;seen.add(to);from=to}
 return true;
}
export function createTraversal(start,domains){
 return validateTraversal(start,domains)?{domains:[...domains],cursor:0,hold:0}:null;
}
export function traverseNext(local,route){
 if(!local.active||route.cursor>=route.domains.length)return false;
 const to=route.domains[route.cursor],choice=availableConnections(local).findIndex(([j])=>j===to);
 if(choice<0)return false;
 // Use the same portal entry as a hand-selected connection. The route has its
 // own cursor and explicit return-to-origin control; it is not a nested dive.
 local.stack.length=0;
 if(!followConnection(local,choice,[0,0]))return false;
 local.stack.length=0;route.cursor++;route.hold=0;return true;
}
