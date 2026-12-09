import assert from 'node:assert/strict';
import {dragPosition,releasePage,settlePosition,visibleSurface,clipSurface} from '../shop/gallery-motion.js';
assert.equal(dragPosition(0,-100,200,3),.5);assert.equal(dragPosition(1,100,200,3),.5);
assert.ok(dragPosition(0,999,200,3)>=-.16);assert.ok(dragPosition(2,-999,200,3)<=2.16);
assert.equal(releasePage(0,.3,0,3),0);assert.equal(releasePage(0,.3,2,3),1);assert.equal(releasePage(1,.6,-2,3),0);assert.equal(releasePage(2,2.16,3,3),2);
assert.equal(settlePosition(.3,1,0),.3);assert.ok(settlePosition(.3,1,.1)>.3&&settlePosition(.3,1,.1)<1);assert.equal(settlePosition(.3,1,.34),1);
assert.ok(visibleSurface(0,.5,3)&&visibleSurface(1,.5,3));assert.equal(visibleSurface(2,.5,3),false);
assert.deepEqual(clipSurface({left:0,top:10,right:100,bottom:70,width:100,height:60},{left:40,top:0,right:120,bottom:60}),{left:40,top:10,right:100,bottom:60,width:60,height:50});assert.equal(clipSurface({left:0,top:0,right:10,bottom:10,width:10,height:10},{left:20,top:0,right:30,bottom:10}),null);
console.log('Continuous gallery drag, velocity, edge resistance, settling and clipped optical anchors passed');
