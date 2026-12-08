// Local exploration is independent of the authored score. Camera transforms are bounded,
// reversible, and use viewport-height units. No movement is replaced or duplicated.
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
export function createExplore(){return {active:false,anchor:0,region:-1,goal:neutral(),pose:neutral(),stack:[]}}
export function enter(s,anchor){s.active=true;s.anchor=bound(finite(anchor),0,1);s.region=-1;s.goal=neutral();s.stack=[]}
export function exit(s){s.active=false;s.goal=neutral();s.stack=[];s.region=-1}
export function reset(s){s.goal=neutral();s.stack=[];s.region=-1}
export function preset(s,index,region){const p=profiles[index]?.[region];if(!s.active||!p)return false;s.stack=[];s.region=region;const [depth,yaw,pitch,travel,detail,twist]=p;s.goal={...neutral(),depth,yaw,pitch,travel,detail,twist};return true}
export function zoom(s,delta,focus=[0,0]){if(!s.active)return;const old=s.goal.depth,next=bound(old+finite(delta),-0.8,MAX_DEPTH);const a=Math.exp(-old*.48),b=Math.exp(-next*.48);s.goal.x=bound(s.goal.x+finite(focus[0])*(a-b),-3,3);s.goal.y=bound(s.goal.y+finite(focus[1])*(a-b),-3,3);s.goal.depth=next}
export function orbit(s,dx,dy){if(!s.active)return;s.goal.yaw=bound(s.goal.yaw+finite(dx),-2.8,2.8);s.goal.pitch=bound(s.goal.pitch+finite(dy),-1.1,1.1)}
export function pan(s,dx,dy){if(!s.active)return;const scale=Math.exp(-s.goal.depth*.48);s.goal.x=bound(s.goal.x+finite(dx)*scale,-3,3);s.goal.y=bound(s.goal.y+finite(dy)*scale,-3,3)}
export function travel(s,d){if(s.active)s.goal.travel=bound(s.goal.travel+finite(d),-4,4)}
export function dive(s,focus=[0,0]){if(!s.active||s.stack.length>=MAX_NESTING||s.goal.depth>=MAX_DEPTH-.25)return false;s.stack.push({...s.goal});zoom(s,1.12,focus);s.goal.travel=bound(s.goal.travel+.48,-4,4);s.goal.detail=bound(s.goal.detail+.2,0,1);s.goal.twist=bound(s.goal.twist+.22,-1,1);return true}
export function ascend(s){if(!s.active||!s.stack.length)return false;s.goal=s.stack.pop();return true}
export function updateExplore(s,dt,immediate=false){const k=immediate?1:1-Math.exp(-bound(finite(dt),0,.1)*7);for(const name of Object.keys(s.pose)){s.pose[name]+=(s.goal[name]-s.pose[name])*k;if(Math.abs(s.pose[name]-s.goal[name])<1e-5)s.pose[name]=s.goal[name]}return s.pose}
export function uniforms(s){const p=s.pose;return {view:[p.x,p.y,p.depth,p.travel],rotation:[p.yaw,p.pitch,p.twist,p.detail]}}
export function canDive(s){return s.active&&s.stack.length<MAX_NESTING&&s.goal.depth<MAX_DEPTH-.25}
