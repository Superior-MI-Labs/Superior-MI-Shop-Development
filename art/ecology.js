// A bounded energy exchange over the existing mathematical connection graph.
// Energy is a scalar artistic state; no duplicate world graph or persistence.
import {connections} from './explore.js';
import {acts,score as sampleScore} from './score.js';
const N=connections.length;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function createEcology(){return {energy:new Float64Array(N),next:new Float64Array(N),re:new Float64Array(N),im:new Float64Array(N),nr:new Float64Array(N),ni:new Float64Array(N)}}
export function excite(s,index,amount){if(!Number.isInteger(index)||index<0||index>=N||!Number.isFinite(amount))return false;const a=Math.max(0,amount);s.energy[index]=clamp(s.energy[index]+a,0,1);s.re[index]=clamp(s.re[index]+a*.7,-1,1);const mag=Math.hypot(s.re[index],s.im[index]);if(mag>1){s.re[index]/=mag;s.im[index]/=mag}return true}
export function evolveEcology(s,dt){
 dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const decay=Math.exp(-dt*.085),transfer=1-Math.exp(-dt*.38);
 s.next.fill(0);s.nr.fill(0);s.ni.fill(0);
 for(let i=0;i<N;i++){const e=s.energy[i]*decay,out=e*transfer;s.next[i]+=e-out;const row=connections[i];for(const [j] of row)s.next[j]+=out/row.length;
  // Complex amplitudes rotate, attenuate, and interfere at directed junctions.
  const angle=dt*(1.5+i*.11),damp=Math.exp(-dt*.24),c=Math.cos(angle)*damp,sn=Math.sin(angle)*damp;
  const x=s.re[i]*c-s.im[i]*sn,y=s.re[i]*sn+s.im[i]*c,share=transfer/row.length;
  s.nr[i]+=x*(1-transfer);s.ni[i]+=y*(1-transfer);
  for(const [j] of row){const lag=.32+.13*Math.abs(j-i),lc=Math.cos(lag),ls=Math.sin(lag);s.nr[j]+=(x*lc-y*ls)*share;s.ni[j]+=(x*ls+y*lc)*share}}
 // Saturation dissipates excess. No spontaneous energy creation or negative values.
 for(let i=0;i<N;i++)s.next[i]=clamp(s.next[i]);[s.energy,s.next]=[s.next,s.energy];
 for(let i=0;i<N;i++){const mag=Math.hypot(s.nr[i],s.ni[i]);if(mag>1){s.nr[i]/=mag;s.ni[i]/=mag}}
 [s.re,s.nr]=[s.nr,s.re];[s.im,s.ni]=[s.ni,s.im];
}
export function clearEcology(s){for(const a of [s.energy,s.next,s.re,s.im,s.nr,s.ni])a.fill(0)}
export function resonance(s,index){const edges=connections[index]??[];return [s.energy[index]??0,...Array.from({length:3},(_,i)=>edges[i]?s.energy[edges[i][0]]:0)]}
export function totalEnergy(s){return s.energy.reduce((a,b)=>a+b,0)}
// Score-driven interaction weights. Independent fields remain exactly available at zero strength.
export function couplingWeights(score,strength){
 const k=clamp(strength),w=score.weights,e=score.extra;
 return [k*Math.min(w[3],w[4]) ,k*Math.min(e[1],e[3]),k*Math.min(e[1],e[2]),k*Math.min(w[4],e[5])];
}

export function harmonic(s,index){return [s.re[index]??0,s.im[index]??0,...Array.from({length:2},(_,i)=>{const j=connections[index]?.[i]?.[0];return j===undefined?0:s.re[j]})]}
export function waveNorm(s){return s.re.reduce((sum,x,i)=>sum+Math.hypot(x,s.im[i]),0)}
const domains=acts.map((_,i)=>sampleScore(i/(acts.length-1)));
// Local ecosystems are bounded mixtures of adjacent operators. No new scenes or graph.
export function enrichScore(base,s,index,detail,strength){
 const k=clamp(detail)*clamp(strength);if(k<=0||!connections[index])return base;
 const w=[...base.weights],e=[...base.extra];const edges=connections[index];
 for(const [j] of edges){const activity=(.10+.18*s.energy[j]) *k/edges.length;
  for(let i=0;i<w.length;i++)w[i]=clamp(w[i]+(1-w[i])*domains[j].weights[i]*activity);
  for(let i=0;i<e.length;i++){if(i===4&&base.extra[i]<.002)continue;e[i]=clamp(e[i]+(1-e[i])*domains[j].extra[i]*activity)}
 }
 return {...base,weights:w,extra:e};
}
