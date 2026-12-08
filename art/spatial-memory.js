// Bounded local-chart energy samples. No persistence outside the running artwork.
// A trace survives camera navigation and domain traversal, decaying in simulation time.
import {screenToChart} from './discovery.js';
export const TRACE_CAP=16,TRACE_LIFE=18;
export function createMemory(){return {domains:new Map(),last:null}}
export function forgetPointer(m){m.last=null}
export function resetMemory(m){m.domains.clear();m.last=null}
export function writeTrace(m,domain,screen,pose,now){
 const point=screenToChart(screen,pose);if(!point||!Number.isFinite(now)||point.some(x=>Math.abs(x)>12)){forgetPointer(m);return false}
 const old=m.last;
 if(!old||old.domain!==domain){m.last={domain,point,now};return false}
 const dt=(now-old.now)/1000,dx=point[0]-old.point[0],dy=point[1]-old.point[1],distance=Math.hypot(dx,dy);
 if(dt>.3||dt<0){m.last={domain,point,now};return false}
 if(dt<.045||distance<.018)return false;
 m.last={domain,point,now};
 if(distance>1.5)return false;
 let samples=m.domains.get(domain);if(!samples){samples=[];m.domains.set(domain,samples)}
 const speed=distance/Math.max(.045,dt),energy=Math.min(1,.25+speed*.19);
 samples.push({point,vector:[dx/distance,dy/distance],energy,age:0});if(samples.length>TRACE_CAP)samples.shift();return true;
}
export function evolveMemory(m,dt){dt=Math.max(0,Math.min(.1,dt));for(const [domain,list] of m.domains){for(const item of list)item.age+=dt;const live=list.filter(item=>item.age<TRACE_LIFE);if(live.length)m.domains.set(domain,live);else m.domains.delete(domain)}}
export function packMemory(m,domain){const samples=m.domains.get(domain)??[],points=new Float32Array(TRACE_CAP*4),directions=new Float32Array(TRACE_CAP*2);samples.forEach((s,i)=>{points.set([...s.point,s.energy*Math.exp(-s.age*.19),s.age],i*4);directions.set(s.vector,i*2)});return {points,directions}}
