import assert from 'node:assert/strict';import {acts,score,step,advance} from '../art/score.js';import {fragmentSource} from '../art/shader.js';
assert.equal(acts.length,17);for(let i=0;i<=1000;i++){const s=score(i/1000);assert.ok(s.weights.every(x=>x>=0&&x<=1));assert.ok([...s.camera,...s.color,s.dimension,s.bend,s.zoom,s.roll].every(Number.isFinite));assert.ok(s.dimension>=3&&s.dimension<=6)}
assert.deepEqual(score(0).weights,score(1).weights);assert.deepEqual(score(0).color,score(1).color);assert.ok(score(1).camera.every((v,i)=>Math.abs(v-score(0).camera[i])<1e-10));assert.ok(step(0,1,.1)>0&&step(0,1,.1)<1);assert.ok(advance(.999,1)<.01);assert.ok(fragmentSource.includes('hyperEdge')&&fragmentSource.includes('fractal(q)'));console.log('Cyclic artwork score passed');

import {createInteraction,move,evolve,press,release,impulse,leave,clear,pack,scrollImpulse,WAKE_CAP,PULSE_CAP} from '../art/interaction.js';
const f=createInteraction();move(f,[0,0],100);for(let i=1;i<=50;i++)move(f,[i*.12,0],100+i*70);
assert.equal(f.wakes.length,WAKE_CAP);assert.ok(f.velocity[0]>0);assert.ok(Math.hypot(...f.velocity)<=5);assert.ok(f.wakes.every(w=>w.energy<=1));
for(let i=0;i<10;i++)impulse(f,[0,0],i%2+1);assert.equal(f.pulses.length,PULSE_CAP);
press(f);for(let i=0;i<20;i++)evolve(f,.1);assert.equal(f.hold,1);release(f);assert.equal(f.hold,0);
scrollImpulse(f,.1,.05);evolve(f,.1);assert.ok(f.scroll>0&&f.scroll<=1);
const packed=pack(f);assert.equal(packed.wake.length,WAKE_CAP*4);assert.equal(packed.pulses.length,PULSE_CAP*4);assert.ok([...packed.wake,...packed.directions,...packed.pulses,...packed.gesture,...packed.motion].every(Number.isFinite));
leave(f);assert.equal(f.inside,false);assert.equal(f.held,false);for(let i=0;i<70;i++)evolve(f,.1);assert.equal(f.wakes.length,0);assert.equal(f.pulses.length,0);clear(f);assert.deepEqual(f,createInteraction());
assert.ok(fragmentSource.includes('u_wakes[12]')&&fragmentSource.includes('u_pulses[4]')&&fragmentSource.includes('float bridge='));
console.log('Bounded directional wakes, gestures, scroll impulse and reset passed');

import {lorenzStep,lorenzVolume,reactionField,reactionStep,reactionPixels,seedReaction} from '../art/fields.js';
for(let i=0;i<17;i++){const s=score(i/16);assert.equal(s.index,i);assert.equal(s.phase,i/8);assert.equal(s.extra.length,6);assert.ok(s.extra.every(v=>v>=0&&v<=1))}
for(let i=0;i<6;i++)assert.ok(score((9+i)/16).extra[i]>.9);
assert.deepEqual(score(0).extra,score(1).extra);
let lp=[.1,0,0];for(let i=0;i<3000;i++)lp=lorenzStep(lp);assert.ok(lp.every(Number.isFinite));const vol=lorenzVolume(24,5000);assert.equal(vol.length,24**3);assert.ok(vol.some(x=>x>0));
const rf=reactionField(32,24);reactionStep(rf,30);const before=Array.from(rf.b);reactionStep(rf,30);assert.ok(rf.b.some((v,i)=>Math.abs(v-before[i])>.0001));assert.ok([...rf.a,...rf.b].every(v=>Number.isFinite(v)&&v>=0&&v<=1));seedReaction(rf,.2,.2);assert.equal(reactionPixels(rf).length,32*24);
assert.ok(fragmentSource.includes('hopfMap')&&fragmentSource.includes('bulbDE')&&fragmentSource.includes('mirrorBridge')&&fragmentSource.includes('juliaBridge'));
console.log('Extended score, original phase anchors and numerical field tests passed');

import {targetSizes} from '../art/optics.js';
assert.deepEqual(targetSizes(1200,800),{scene:[1200,800],bloom:[400,267],feedback:[256,171]});assert.deepEqual(targetSizes(1,1),{scene:[1,1],bloom:[1,1],feedback:[1,1]});for(const [w,h] of [[1920,1080],[1080,1920],[3,2000]]){const s=targetSizes(w,h);assert.ok(Math.max(...s.feedback)<=256&&s.feedback.every(x=>x>=1))}
assert.ok(fragmentSource.includes('u_feedback')&&fragmentSource.includes('u_hdr'));console.log('Optical target bounds and feedback contract passed');
