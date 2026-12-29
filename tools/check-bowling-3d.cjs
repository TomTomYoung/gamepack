// Run with Node 20+ from this file's directory. No network or third-party setup.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2]||path.resolve(__dirname,'../tofu/bowling-3d/index.html'),'utf8');
const raw=Array.from(source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),m=>m[1]);
const find=key=>raw.find(x=>x.includes(key));
const run=s=>vm.runInThisContext(s);
const engine=run(find('var RAPIER=')+'\n;RAPIER');
const lane=run(find('const Alley=')+'\n;Alley');
const scoring=run(find('const Sushi=')+'\n;Bowling');
const equipment=run('(()=>{const B=Bowling,M=B.materials;const clamp=Alley.clamp;'+find('const Match=').split(' const plain=')[1].split(' const key=')[0].replace(/^/,'const plain=')+';return {profile,ballIds,pinIds,eggAngles}})()');
const {profile,ballIds,pinIds}=equipment;
assert.equal(ballIds.length,486);assert.equal(pinIds.length,460);
for(const k of ballIds)assert.ok(profile(k,true).kg>0);
for(const k of pinIds)assert.ok(profile(k,false).kg>0);
for(const [r,tail,expect] of [[[10],[10,10,10],300],[[5,5],[5,5,5],150],[[9,0],[9,0],90],[[0,0],[0,0],0],[[0,0],[10,7,3],20],[[0,0],[10,10,5],25]]){
 const card=[...Array.from({length:9},()=>r),tail];
 assert.equal(scoring.scores(card)[9],expect);
}
assert.equal(scoring.complete(9,[10,6]),false);assert.equal(scoring.needsRack(9,[10,6]),false);
assert.equal(scoring.needsRack(9,[6,4]),true);
assert.equal(scoring.needsRack(9,[10,10]),true);
assert(Math.abs(lane.fragments.reduce((a,b)=>a+b.share,0)-1)<1e-8);
const defaults={start:0,target:0,speed:8,spin:0,tilt:equipment.eggAngles[0],boiled:true,ball:profile('boiled',true),pins:Array(10).fill(profile('silk',false)),rack:lane.rack()};
function test(name,options){
 const o={...defaults,...options},r=lane.simulate(engine,o);
 assert(r.frames.every(f=>f.every(Number.isFinite)),name);
 assert.equal(r.knocked+r.leave.length,o.rack.length);
 assert.equal(new Set(r.leave.map(x=>x.id)).size,r.leave.length);
 assert.equal(r.frames.length,Math.round(r.t*60)+1);
 assert.equal(r.objects.length,1+o.rack.length+lane.fragments.length*r.split);
 console.log(name,'contact',r.first.toFixed(3),'down',r.knocked,'broken',r.split);
 return r
}
engine.init().then(()=>{
 const a=test('boiled',{}),b=test('vertical',{tilt:equipment.eggAngles[2]});
 assert(a.first>0&&a.split>0&&a.split<=a.knocked);
 assert.notDeepEqual(a.frames[45].slice(0,7),b.frames[45].slice(0,7));
 const g=test('gutter',{target:8});assert(g.gutter&&g.knocked===0&&g.split===0);
 const weak=test('slow',{speed:5.5});assert(weak.first>a.first&&weak.leave.length);
 test('second ball',{rack:weak.leave,target:weak.leave[0].x});
 const regular={boiled:false,ball:profile('classic',true),pins:Array(10).fill(profile('standard',false))};
 const c=test('regular',regular);assert(c.first&&c.split===0);
 const left=test('left spin',{...regular,spin:-.8}),right=test('right spin',{...regular,spin:.8});
 assert(left.frames[100][0]<0&&right.frames[100][0]>0);
 test('miso',{ball:profile('miso',true),boiled:false});
 test('sushi',{ball:profile('sushi0',true),boiled:false,pins:Array.from({length:10},(_,i)=>profile('sushi'+(43*i),false))});
 console.log('OK')
}).catch(e=>{console.error(e);process.exitCode=1})
