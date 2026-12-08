// A bounded energy exchange over the existing mathematical connection graph.
// Energy is a scalar artistic state; no duplicate world graph or persistence.
import {connections} from './explore.js';
const N=connections.length;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function createEcology(){return {energy:new Float64Array(N),next:new Float64Array(N)}}
export function excite(s,index,amount){if(!Number.isInteger(index)||index<0||index>=N||!Number.isFinite(amount))return false;s.energy[index]=clamp(s.energy[index]+Math.max(0,amount),0,1);return true}
export function evolveEcology(s,dt){
 dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const decay=Math.exp(-dt*.085),transfer=1-Math.exp(-dt*.38);
 s.next.fill(0);
 for(let i=0;i<N;i++){const e=s.energy[i]*decay,out=e*transfer;s.next[i]+=e-out;const row=connections[i];for(const [j] of row)s.next[j]+=out/row.length}
 // Saturation dissipates excess. No spontaneous energy creation or negative values.
 for(let i=0;i<N;i++)s.next[i]=clamp(s.next[i]);[s.energy,s.next]=[s.next,s.energy];
}
export function clearEcology(s){s.energy.fill(0);s.next.fill(0)}
export function resonance(s,index){const edges=connections[index]??[];return [s.energy[index]??0,...Array.from({length:3},(_,i)=>edges[i]?s.energy[edges[i][0]]:0)]}
export function totalEnergy(s){return s.energy.reduce((a,b)=>a+b,0)}
// Score-driven interaction weights. Independent fields remain exactly available at zero strength.
export function couplingWeights(score,strength){
 const k=clamp(strength),w=score.weights,e=score.extra;
 return [k*Math.min(w[3],w[4]) ,k*Math.min(e[1],e[3]),k*Math.min(e[1],e[2]),k*Math.min(w[4],e[5])];
}
