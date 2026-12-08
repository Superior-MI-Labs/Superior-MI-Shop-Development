// A bounded energy exchange over the existing mathematical connection graph.
// Energy is a scalar artistic state; no duplicate world graph or persistence.
import {connections} from './explore.js';
import {acts,score as sampleScore} from './score.js';
const N=connections.length;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function createEcology(){return {energy:new Float64Array(N),next:new Float64Array(N),re:new Float64Array(N),im:new Float64Array(N),nr:new Float64Array(N),ni:new Float64Array(N),maturity:new Float64Array(N)}}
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
 // Slow material response to transient energy: formation lags excitation and decays after it.
 for(let i=0;i<N;i++){const target=clamp(s.energy[i]*1.55+Math.hypot(s.re[i],s.im[i])*.35);const rate=target>s.maturity[i]?.52:.16;s.maturity[i]=clamp(s.maturity[i]+(target-s.maturity[i])*(1-Math.exp(-dt*rate)))}
}
export function clearEcology(s){for(const a of [s.energy,s.next,s.re,s.im,s.nr,s.ni,s.maturity])a.fill(0)}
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

// Exploration scale, rather than a second timeline, drives the morphology.
export function localDetail(pose){return clamp(Math.max(pose.detail,Math.max(0,pose.depth)/5.4*.86))}
export function morphology(base,pose,s,index,time,strength){
 const d=localDetail(pose),k=clamp(strength),w=base.weights,e=base.extra;
 if(k<=0||d<=0)return [0,0,0,0];
 const activity=s.maturity[index]??0,cycle=.5+.5*Math.sin((Number.isFinite(time)?time:0)*.095+index*.61+pose.depth*.8);
 const passage=clamp(k*d*Math.max(w[0],w[1],w[2],w[4]*.86,e[2]*.72));
 // A continuous parameter of a gyroid / Schwarz P / diamond nodal family.
 const topology=clamp(k*d*(.65+.35*cycle)+activity*d*.18*k);
 const formation=clamp(k*d*(.28+.72*activity));
 return [passage,topology,formation,k*d];
}

// Optional autonomous excitation is separate from passive graph evolution, preserving
// its energy-decay contract. No clocks or random state outside the artwork.
export function ambientExcitation(s,index,time,dt,strength){
 if(!Number.isFinite(time)||!Number.isFinite(dt)||!connections[index]||strength<=0)return;
 const cycle=.5+.5*Math.sin(time*.19+index*1.37);
 const breath=cycle*cycle*(.55+.45*Math.sin(time*.071+index*.43)**2);
 excite(s,index,clamp(dt,0,.1)*clamp(strength)*(.008+.032*breath));
}
export function spatialProfile(pose,s,index,time,strength){
 const k=clamp(strength),d=localDetail(pose);if(k<=0||d<=0)return [0,0,0,0];
 const t=Number.isFinite(time)?time:0,energy=s.energy[index]??0,maturity=s.maturity[index]??0;
 const curve=k*d*(.55+.45*Math.sin(t*.075+index*.39)**2);
 const scale=clamp(Math.max(0,pose.depth)/5.4,0,1)*3;
 const fracture=clamp(k*d*(.12+.32*(.5+.5*Math.sin(t*.22+index))+energy*.42)*(1-maturity*.52));
 return [curve,scale,fracture,k*d*(.38+.62*maturity)];
}
// Logarithmic scale blends adjacent levels continuously, including exact endpoints.
export function scaleBlend(level){const v=clamp(level,0,3),i=Math.floor(v),f=v-i;return [2**i,2**Math.min(3,i+1),f*f*(3-2*f)]}
