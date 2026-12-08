import assert from 'node:assert/strict';import {stations,journeyPose,routeProgress,sumRoute,basis,rayAt,worldAnchor,projectAnchor} from '../substrate/world.js';
import {vertexSource,fragmentSource} from '../substrate/shader.js';
assert.equal(stations.length,6);assert.equal(new Set(stations.map(s=>s.id)).size,6);assert.ok(stations.every(s=>s.items.length===3&&s.way.every(Number.isFinite)));
for(let i=0;i<=stations.length;i++){const p=journeyPose(i);assert.deepEqual(p.position,i===0?[0,0,0]:stations[i-1].way);assert.ok(Math.abs(p.travel)<1e-10);assert.ok(Math.abs(p.roll)<1e-10)}
for(let i=0;i<=300;i++){const p=journeyPose(i/50);assert.ok([...p.position,...p.look,...p.accent,p.roll,p.phase].every(Number.isFinite));const b=basis(p.look,p.roll),r=rayAt(.21,.72,1.6,b);assert.ok(Math.abs(Math.hypot(...r)-1)<1e-8);const anchor=worldAnchor(.21,.72,1.6,p),q=projectAnchor(anchor,1.6,p);assert.ok(Math.abs(q[0]-.21)<1e-8&&Math.abs(q[1]-.72)<1e-8)}
assert.equal(routeProgress(80,1400,800,80),0);assert.equal(routeProgress(-1000,1400,800,80),1);assert.equal(sumRoute([{top:-1000,height:1400},{top:900,height:1400}],800,80),1);
for(const s of [vertexSource,fragmentSource])assert.ok(s.startsWith('#version 300 es'));assert.ok(fragmentSource.includes('potential(pos)'));assert.ok(fragmentSource.includes('u_glass'));
console.log('Substrate route continuity, camera rays, world-anchor projection and shader contract passed');

import {materialAnchors,materialState} from '../substrate/world.js';
for(let i=0;i<=300;i++){const t=i/50,a=materialAnchors(t);assert.ok(Math.abs(a.reduce((n,x)=>n+x.weight,0)-1)<1e-10);assert.ok(a.every(x=>x.weight>=0&&x.weight<=1&&x.point.every(Number.isFinite)));const v=materialState(800-i*6,2000-i*6,800);assert.ok(Object.values(v).every(x=>x>=0&&x<=1))}
for(let i=1;i<=stations.length;i++){const a=materialAnchors(i).find(x=>x.weight===1);assert.deepEqual(a.point,[stations[i-1].way[0],stations[i-1].way[1],stations[i-1].way[2]+3.8])}
assert.equal(materialState(800,1600,800).assembly,0);assert.equal(materialState(0,1000,800).assembly,1);assert.equal(materialState(-1200,-100,800).assembly,0);assert.equal(materialState(0,1000,800).focus,1);
assert.ok(fragmentSource.includes('u_anchors[2]')&&fragmentSource.includes('u_material')&&fragmentSource.includes('fracture'));
console.log('Persistent destination anchors, reversible material assembly and focus tests passed');
