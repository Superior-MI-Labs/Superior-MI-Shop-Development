// Hysteretic frame pacing. This is measured frame cadence, not GPU temperature.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function qualityGovernor(ceiling){return {scale:ceiling,ceiling,mean:0,slow:0,fast:0,cooldown:0}}
export function resetCadence(s){s.mean=0;s.slow=0;s.fast=0;s.cooldown=0}
export function setCeiling(s,ceiling){s.ceiling=ceiling;s.scale=Math.min(s.scale,ceiling);resetCadence(s);return s.scale}
export function observeCadence(s,ms){
 if(!Number.isFinite(ms)||ms<12||ms>500)return false;
 const dt=ms/1000;s.mean=s.mean?s.mean+(ms-s.mean)*(1-Math.exp(-dt*2)):ms;
 s.cooldown=Math.max(0,s.cooldown-dt);
 s.slow=s.mean>67?s.slow+dt:Math.max(0,s.slow-dt*2);
 s.fast=s.mean<38?s.fast+dt:Math.max(0,s.fast-dt*3);
 if(s.cooldown>0)return false;
 const floor=Math.min(.30,s.ceiling);
 let next=s.scale;
 if(s.slow>1.6&&s.scale>floor+.001)next=Math.max(floor,s.scale*.82);
 else if(s.fast>12&&s.scale<s.ceiling-.001)next=Math.min(s.ceiling,s.scale+.035);
 if(Math.abs(next-s.scale)<.001)return false;
 s.scale=next;s.slow=s.fast=0;s.cooldown=4;return true;
}
export function depthBudget(scale,automatic){return !automatic||scale>=.46?16:scale>=.36?12:10}
