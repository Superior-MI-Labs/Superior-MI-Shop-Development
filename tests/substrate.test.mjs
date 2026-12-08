import assert from 'node:assert/strict';import {stations,journeyPose,routeProgress,sumRoute,basis,rayAt,worldAnchor,projectAnchor} from '../substrate/world.js';
import {vertexSource,fragmentSource} from '../substrate/shader.js';
assert.equal(stations.length,6);assert.equal(new Set(stations.map(s=>s.id)).size,6);assert.ok(stations.every(s=>s.items.length===3&&s.way.every(Number.isFinite)));
for(let i=0;i<=stations.length;i++){const p=journeyPose(i);assert.deepEqual(p.position,i===0?[0,0,0]:stations[i-1].way);assert.ok(Math.abs(p.travel)<1e-10);assert.ok(Math.abs(p.roll)<1e-10)}
for(let i=0;i<=300;i++){const p=journeyPose(i/50);assert.ok([...p.position,...p.look,...p.accent,p.roll,p.phase].every(Number.isFinite));const b=basis(p.look,p.roll),r=rayAt(.21,.72,1.6,b);assert.ok(Math.abs(Math.hypot(...r)-1)<1e-8);const anchor=worldAnchor(.21,.72,1.6,p),q=projectAnchor(anchor,1.6,p);assert.ok(Math.abs(q[0]-.21)<1e-8&&Math.abs(q[1]-.72)<1e-8)}
assert.equal(routeProgress(80,1400,800,80),0);assert.equal(routeProgress(-1000,1400,800,80),1);assert.equal(sumRoute([{top:-1000,height:1400},{top:900,height:1400}],800,80),1);
for(const s of [vertexSource,fragmentSource])assert.ok(s.startsWith('#version 300 es'));assert.ok(fragmentSource.includes('potential(pos)'));assert.ok(fragmentSource.includes('u_glass'));
console.log('Substrate route continuity, camera rays, world-anchor projection and shader contract passed');
