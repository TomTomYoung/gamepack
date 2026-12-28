const assert=require('node:assert/strict');
const {
  patienceSeeded,patienceSearch,patienceKey,patienceMoves,patienceChild,
  patienceHint,patienceMove,patienceDraw,patienceComplete,patienceTargets,
  patienceDeal,patienceCatalog,patienceDecode,patienceDifficulty,patienceProof
}=require('../tools/patience.cjs');

function solve(s,options={}){
  const saved=structuredClone(s);
  const it=patienceSearch(s,{maxMs:Infinity,...options});
  let r;
  do r=it.next();while(!r.done);
  assert.deepEqual(s,saved);
  return r.value;
}
function deck(s){
  const a=[...s.stock,...Object.values(s.piles).flat()];
  for(const symbol of s.sets)for(let i=0;i<13;i++)a.push(symbol*13+i);
  return a.sort((x,y)=>x-y);
}
function apply(s,m){
  return m.src==='stock'?patienceDraw(s):patienceMove(s,m.src,m.to);
}
function replay(start,moves){
  const s=structuredClone(start),original=deck(s);
  for(const m of moves){
    assert(!patienceComplete(s));
    assert(apply(s,m),JSON.stringify(m));
    assert.deepEqual(deck(s),original);
    for(const k of s.cols)assert(s.down[k]>=0&&s.down[k]<=Math.max(0,s.piles[k].length-1));
  }
  assert(patienceComplete(s));
  return s;
}

// The optimized enumerator must cover all distinct UI successors. Exhaustive
// UI candidates include home withdrawals, split runs and every empty column.
function compareMoves(s){
  const parent=patienceKey(s),all=new Set(),fast=new Set();
  for(const k of Object.keys(s.piles)){
    const sources=k.startsWith('t')?s.piles[k].map((_,i)=>k+':'+i):[k];
    for(const src of sources)for(const to of patienceTargets(s,src)){
      const copy=structuredClone(s);
      assert(patienceMove(copy,src,to));
      all.add(patienceKey(copy));
    }
  }
  const draw=structuredClone(s);
  if(patienceDraw(draw))all.add(patienceKey(draw));
  for(const m of patienceMoves(s)){
    const next=patienceChild(s,m);
    assert(next);fast.add(patienceKey(next));
  }
  all.delete(parent);fast.delete(parent);
  assert.deepEqual(fast,all);
  assert.equal(parent,patienceKey(s));
}

const f=patienceSeeded('freecell',1,42),key=patienceKey(f);
[f.piles.t0,f.piles.t1]=[f.piles.t1,f.piles.t0];
assert.equal(patienceKey(f),key);
assert.notEqual(patienceKey(f,false),patienceKey(patienceSeeded('freecell',1,42),false));
assert(patienceMove(f,'t0','r0'));
const parked=patienceKey(f);
assert(patienceMove(f,'r0','r2'));
assert.equal(patienceKey(f),parked);
assert.equal(solve(f,{maxNodes:0}).status,'limit');
assert.equal(solve(f,{maxMs:0}).status,'timeout');
assert.equal(solve(f,{maxSeen:1}).status,'limit');
assert.equal(solve(f,{maxOpen:1}).status,'limit');
assert.equal(patienceProof(f,[{src:'stock'}]),null);

const sp=patienceSeeded('spider',4,3),spKey=patienceKey(sp);
[sp.piles.t0,sp.piles.t1]=[sp.piles.t1,sp.piles.t0];
assert.notEqual(patienceKey(sp),spKey);
for(let i=0;i<5;i++)assert(patienceDraw(sp));
const noStock=patienceKey(sp);
[sp.piles.t0,sp.piles.t1]=[sp.piles.t1,sp.piles.t0];
assert.equal(patienceKey(sp),noStock);
sp.down.t1--;
assert.notEqual(patienceKey(sp),noStock);

// With no legal card move, cycling a three-card stock must terminate.
const blocked=patienceSeeded('klondike',3,462);
assert.equal(solve(blocked).expanded,9);
assert.equal(solve(blocked).status,'exhausted');
assert.equal(solve(blocked,{maxNodes:1}).status,'limit');

// A move outside the saved solution can still lead back into that solution.
const first=patienceCatalog('freecell',1)[0];
const alternate=patienceSeeded('freecell',1,first.seed);
const routes=patienceProof(alternate,patienceDecode(first.code));
assert(patienceMove(alternate,'t5:5','r0'));
assert(!routes.has(patienceKey(alternate,false)));
const joined=solve(alternate,{maxNodes:1,routes});
assert.equal(joined.status,'solved');
replay(alternate,joined.moves);

let deals=0,total=0;
for(const [kind,levels] of [['freecell',[1]],['klondike',[1,3]],['spider',[1,2,4]]]){
  for(const level of levels){
    const catalog=patienceCatalog(kind,level),initialKeys=new Set();
    assert.equal(catalog.length,30);
    assert.equal(patienceDeal(kind,level,'random',null,30).deal.id,30);
    let last=0,previousGrade=0;
    for(const d of catalog){
      const s=patienceSeeded(kind,level,d.seed),moves=patienceDecode(d.code);
      const full=Array.from({length:kind==='spider'?104:52},(_,i)=>i%(kind==='spider'?13*level:52));
      assert.deepEqual(deck(s),full.sort((x,y)=>x-y));
      initialKeys.add(patienceKey(s));
      const score=patienceDifficulty(moves.length,d.expanded);
      assert(score>=last&&(d.grade===previousGrade||score>last));
      last=score;previousGrade=d.grade;
      assert(patienceProof(s,moves));
      const end=replay(s,moves);
      assert.equal(solve(end).moves.length,0);
      assert.equal(solve(end).status,'solved');
      if(d.id===1||process.argv.includes('--all')){
        const result=solve(s);
        assert.equal(result.status,'solved');
        assert.equal(result.expanded,d.expanded);
        assert.deepEqual(result.moves,moves);
        const mid=structuredClone(s);
        for(const [i,m] of moves.entries()){
          if(i%17===0&&d.id===1)compareMoves(mid);
          if(i===moves.length-6){
            const tail=solve(mid);
            assert.equal(tail.status,'solved');replay(mid,tail.moves);
          }
          assert(apply(mid,m));
        }
      }
      deals++;total+=moves.length;
    }
    assert.equal(initialKeys.size,catalog.length);
    for(const filter of ['1','2','3','any','random']){
      const fresh=patienceDeal(kind,level,filter,catalog[0].seed);
      assert(fresh);
      if(filter==='random'){assert(!fresh.deal);assert.equal(fresh.route.size,0);continue}
      assert.notEqual(fresh.deal.seed,catalog[0].seed);
      if(filter!=='any')assert.equal(fresh.deal.grade,+filter);
      assert(fresh.route.has(patienceKey(fresh.initial,false)));
    }
    // Two boards with identical exposed cards must give identical plain hints.
    if(kind!=='freecell'){
      const a=patienceSeeded(kind,level,38),b=structuredClone(a);
      b.stock.reverse();
      for(const k of b.cols)b.piles[k].unshift(...b.piles[k].splice(0,b.down[k]).reverse());
      assert.notEqual(patienceKey(a),patienceKey(b));
      assert.deepEqual(patienceHint(a),patienceHint(b));
      [b.stock[0],b.stock[1]]=[b.stock[1],b.stock[0]];
      assert.deepEqual(patienceHint(a),patienceHint(b));
    }
    console.log(kind,level,catalog.length,'verified');
  }
}
console.log(deals,'deals,',total,'legal moves, all cleared');
