'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const r=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../games/sugoroku-rules.js'),'utf8')+';sugorokuRules');
let seed=12345;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
const tick=s=>assert(r.step(s,'tick',random));
function land(s,die){
  assert(r.step(s,'roll',()=>(die-.5)/6));
  assert.equal(s.dice,die);
  assert(!r.step(s,'roll'));
  while(s.phase==='move')tick(s);
  assert.equal(s.phase,'land');tick(s);
}
function at(pos,die,exact=false){
  const s=r.start(false,{exact,count:2});
  s.people[0].pos=pos;land(s,die);
  return s;
}
assert.equal(at(27,4).phase,'over');
assert.equal(at(27,2,true).phase,'over');
const back=at(26,5,true);
assert.equal(back.people[0].pos,27);
assert.equal(back.dir,-1);
while(back.phase==='move')tick(back);
tick(back);
assert.equal(back.people[0].pos,24);
assert.equal(back.phase,'pass'); // No infinite loop between 24 and 27.
const skip=at(7,2);
tick(skip);land(skip,1);tick(skip);
assert.equal(skip.phase,'rest');tick(skip);tick(skip);
assert.equal(skip.turn,1);assert.equal(skip.people[0].skip,false);
const extra=at(4,2);
tick(extra);assert.equal(extra.turn,0);assert.equal(extra.phase,'roll');
for(const [action,rng,expected] of [[0,.8,13],[1,.1,16],[1,.9,9]]){
  const fork=at(10,1);
  assert(!r.step(fork,3));assert(r.step(fork,action,()=>rng));
  while(fork.phase==='move')tick(fork);
  tick(fork);
  assert.equal(fork.people[0].pos,expected);
  assert.equal(fork.phase,'pass');assert(!fork.people[0].skip);
}
for(let i=0;i<3;i++){
  const s=r.start(true);
  assert(!r.step(s,'roll'));
  assert(r.step(s,i,random));const p=s.people[0];
  const pay=r.payday(p),cash=p.cash;
  p.pos=6;land(s,6);
  assert.equal(p.pos,7);assert.equal(p.cash,cash+pay);
  assert.equal(s.choice.kind,'home');
  assert(r.step(s,0,random));assert.equal(p.property,150);
  s.phase='roll';p.pos=13;land(s,5);
  assert.equal(p.pos,14);assert.equal(s.choice.kind,'lifeStyle');
  assert(r.step(s,i,random));s.phase='roll';p.pos=19;land(s,6);
  assert.equal(p.pos,21);assert.equal(s.choice.kind,'dream');
  assert(s.choice.title.includes(['二人','相棒','工房'][i]));
}
const tie=r.start(true,{count:2});
Object.assign(tie.people[0],{place:2,cash:130});
tie.people[1].place=1;
assert.equal(r.rank(tie)[0].i,1);
tie.people[0].mem++;
assert.equal(r.rank(tie)[0].i,0);
for(const mode of ['race','exact','life']){
  const jobs=[0,0,0],scores=[0,0,0];let games=0;
  for(let k=0;k<5000;k++){
    const count=2+k%3,humans=1+k%count;
    let s=r.start(mode==='life',{count,humans,exact:mode==='exact'});
    assert.equal(s.people.filter(p=>!p.cpu).length,humans);
    let steps=0;
    while(s.phase!=='over'){
      assert(++steps<2500,'stalled');
      if(steps%25===0&&k%10===0)s=JSON.parse(JSON.stringify(s));
      assert(r.step(s,r.auto(s,random),random));
      assert(s.people[s.turn].pos>=0&&s.people[s.turn].pos<=r.goal);
    }
    games++;
    if(s.life){
      for(const p of s.people){
        assert.equal(p.pos,r.goal);
        for(const key of ['job','home','lifeStyle'])assert(Number.isInteger(p[key])&&p[key]>=0&&p[key]<3);
        assert(Number.isFinite(r.points(p)));
        jobs[p.job]++;scores[p.job]+=r.points(p);
      }
      assert.equal(new Set(s.people.map(p=>p.place)).size,count);
    }else assert.equal(r.rank(s)[0].p.pos,r.goal);
  }
  console.log(mode,games,'games passed',mode==='life'?scores.map((n,i)=>(n/jobs[i]).toFixed(2)):'');
}
