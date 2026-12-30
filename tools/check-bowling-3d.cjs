// Run with Node 20+ from this file's directory. No network or third-party setup.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2]||path.resolve(__dirname,'../tofu/bowling-3d/index.html'),'utf8');
const raw=Array.from(source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),m=>m[1]);
const find=key=>raw.find(x=>x.includes(key));
for(const clip of ['music','foley','fanfare']){
 const data=source.split('id="track-'+clip+'">')[1].split('</script>')[0];
 const bytes=Buffer.from(data,'base64');
 assert(bytes.length>20000&&bytes.subarray(0,3).toString()==='ID3',clip+' MP3 missing')
}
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
 assert(r.events.every((e,i)=>!i||e.t>=r.events[i-1].t));
 const fallen=r.events.filter(e=>e.kind==='down');
 assert.equal(fallen.length,r.knocked,name);
 assert.equal(new Set(fallen.map(e=>e.id)).size,fallen.length);
 assert.equal(r.events.filter(e=>e.kind==='crack').length,r.split);
 assert.equal(r.events.filter(e=>e.initial).length,r.first?1:0);
 assert.equal(r.events.filter(e=>e.kind==='gutter').length,+r.gutter);
 assert.equal(r.objects.length,1+o.rack.length+lane.fragments.length*r.split);
 console.log(name,'contact',r.first.toFixed(3),'down',r.knocked,'broken',r.split);
 return r
}
// Exercise the exact hull-mounting path with every recipe, both as the
// projectile and the target. Isolate each pair in a short zero-gravity shot.
const food=run('SushiBody');
const recipeIds=ballIds.filter(k=>profile(k,true).sushi);
const byName=(name,ball)=>profile(recipeIds.find(k=>profile(k,ball).name===name),ball);
function allSushi(){
 const dims=[new Set(),new Set()];
 let count=0;
 assert.equal(recipeIds.length,447);
 for(const id of recipeIds){
  const world=new engine.World({x:0,y:0,z:0});world.timestep=1/240;
  const pair=[];
  for(const pin of [false,true]){
   const m=profile(id,!pin),{model,y,q}=food.pose(m,pin);
   const o={type:pin?'pin':'ball',b:world.createRigidBody(engine.RigidBodyDesc.dynamic().setTranslation(0,y,pin?0:3.6).setRotation(q))};
   const {width,height,depth,solids}=model;
   assert(width>0&&height>0&&depth>0);
   if(pin)assert(width<2.63964&&depth<2*(lane.edge-4.572),m.name);
   dims[+pin].add([width,height,depth].join(','));
   food.mount(engine,o,m,model,(obj,hull,_,mu,e)=>world.createCollider(hull.setFriction(mu).setRestitution(e),obj.b));
   assert(Math.abs(o.b.mass()-m.kg)<.001,m.name);
   assert(o.b.numColliders()===solids.length&&solids.length>0,m.name);
   count+=solids.length;
   const inertia=o.b.principalInertia(),com=o.b.localCom();
   for(const a of ['x','y','z'])assert(Number.isFinite(com[a])&&Number.isFinite(inertia[a])&&inertia[a]>0,m.name);
   for(let i=0;i<solids.length;i++)assert.equal(o.b.collider(i).shapeType(),engine.ShapeType.ConvexPolyhedron,m.name);
   pair.push(o.b)
  }
  pair[0].setLinvel({x:0,y:0,z:-38},true);
  for(let j=0;j<24;j++)world.step();
  assert(pair[1].linvel().z<-.01,profile(id,false).name);
  world.free()
 }
 for(const s of dims)assert.equal(s.size,447);
 console.log('sushi:',recipeIds.length,'pairs,',count,'convex colliders, mass/inertia/impact OK')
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
 allSushi();
 const set=run('Sushi.favorites').slice(1,11).map(r=>profile('sushi'+r.i,false));
 const throwFood=(name,heading=0,options={})=>test(name+' '+Math.round(heading*180/Math.PI),{boiled:false,ball:byName(name,true),heading,pins:set,...options});
 const tuna=throwFood('まぐろ');
 assert(tuna.first>0&&tuna.knocked>0&&tuna.split===0);
 const shrimp=throwFood('えび'),lengthwise=throwFood('えび',Math.PI/2);
 assert(shrimp.first>0&&lengthwise.first>0);
 assert.notDeepEqual(shrimp.frames[100].slice(0,3),lengthwise.frames[100].slice(0,3));
 const roe=throwFood('いくら軍艦');
 assert(roe.first>0&&roe.leave.length>0);
 const next=throwFood('玉子',0,{rack:roe.leave,target:roe.leave[0].x});
 for(const [i,place] of roe.leave.entries()){
  const f=next.frames[0],j=7*(i+1);
  assert(Math.abs(f[j+1]-place.y)<.001&&Math.abs(f[j+4]-place.q.y)<.001)
 }
 const up=throwFood('鉄火巻'),side=throwFood('鉄火巻',Math.PI/2);
 assert(up.first>0&&side.first>0);
 assert.notDeepEqual(up.frames[55].slice(0,3),side.frames[55].slice(0,3));
 const hitEgg=test('boiled vs sushi',{pins:set});assert(hitEgg.first>0);
 const hitPin=throwFood('サーモン',0,{pins:regular.pins});assert(hitPin.first>0);
 // The timing reticle and target use screen-facing width and height.
 const samples=[0,310,610,920,1220,1660,1920,2360].map(lane.cursor);
 assert(samples.some(p=>p.x>0)&&samples.some(p=>p.x<0));
 assert(samples.some(p=>p.y>0)&&samples.some(p=>p.y<0));
 for(const ms of [920,2360,3800]){
  const a=lane.lock(1.8,3.6,lane.cursor(ms));
  assert(a.exact&&a.target===1.8&&a.height===3.6);
 }
 const miss=lane.lock(1,2,samples[0]);
 assert(!miss.exact&&miss.target===1+samples[0].x&&miss.height===2+samples[0].y);
 const sideAim={...defaults,style:'under',start:-2,target:2.4,height:2.5};
 const plan=lane.aim(sideAim);
 assert(Math.abs(plan.x+plan.slope*plan.range-sideAim.target)<1e-6);
 assert.equal(lane.aim({...sideAim,height:.6}).slope,plan.slope);
 assert(lane.targetPlane({...defaults,rack:lane.rack().filter(p=>p.id!==0)})>lane.targetPlane(defaults));
 const under=test('underhand',{style:'under',height:1.05});
 const high=test('overhand',{style:'over',height:1.05});
 for(const r of [under,high]){
  assert(r.events.some(e=>e.kind==='land'&&e.t<r.first));
  assert(r.events.some(e=>e.initial&&e.kind==='hit'&&e.t===r.first));
 }
 assert(under.first>0&&high.first>0);
 assert(under.frames[0][1]<4&&high.frames[0][1]>17);
 assert(under.frames[24][1]<2&&high.frames[24][1]>10);
 assert(high.frames[50][1]<5);
 const player=test('same throw in player view',{style:'over',player:true,height:1.05});
 assert.deepEqual(player.frames,high.frames);
 const perfect=test('centred regular',{...regular,style:'under',...lane.lock(0,1.05,lane.cursor(920))});
 assert(perfect.first&&Math.abs(perfect.frames[100][0])<.05);
 const rolled=test('overhand shrimp vs sushi',{boiled:false,style:'over',ball:byName('えび',true),pins:set,heading:Math.PI/4,height:1.05});
 assert(rolled.first>0&&rolled.frames[0][1]>17);
 // Measure where the freely simulated ball crosses the front plane,
 // without pins that would change the trajectory during the last frame.
 for(const style of ['under','over']){
  for(const height of [2.05,3.5]){
   const c={...defaults,...regular,rack:[],start:-1.4,target:2.5,height,style,speed:lane.shotSpeed(.72,height)};
   const {frames}=test('pin plane '+style+' '+height,c),z=-lane.aim(c).range;
   const j=frames.findIndex(f=>f[2]<=z);
   assert(j>0);
   const a=frames[j-1],b=frames[j],u=(z-a[2])/(b[2]-a[2]);
   assert(Math.abs(a[0]+(b[0]-a[0])*u-c.target)<.01);
   assert(Math.abs(a[1]+(b[1]-a[1])*u-height)<.06);
   const full=test('front impact '+style+' '+height,{...regular,style,height,speed:c.speed});
   assert(!full.events.some(e=>e.kind==='land'));
   assert(full.first&&full.knocked>0)
  }
 }
 console.log('OK')
}).catch(e=>{console.error(e);process.exitCode=1})
