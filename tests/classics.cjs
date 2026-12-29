const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

let seed=300003,callback=null;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const noop=()=>{}, field={};
const box=vm.createContext({
  assert,console,structuredClone,window:{},Math:Object.assign(Object.create(Math),{random}),
  document:{querySelector:key=>key==='#field'?field:{addEventListener:noop,showModal:noop},addEventListener:noop},
  setTimeout:fn=>{callback=fn},clearTimeout:()=>{callback=null}
});
function run(s){return vm.runInContext(s,box)}
for(const f of ['kit.js','games/cards.js','games/freecell-graph.js','games/freecell-court.js','games/freecell-deck.js','games/solitaire.js','games/hearts.js','games/stones.js']){
  run(readFileSync(join(__dirname,'..',f),'utf8'));
}
run(`
assert.deepEqual(heartRound([26,0,0,0]),[0,26,26,26]);
assert.deepEqual(heartLegal([11,15,40],[],0,false),[40]);
assert.deepEqual(heartLegal([11,15,4],[{card:40}],0,false),[4]);
assert.deepEqual(heartLegal([11,15,45],[{card:40}],0,false),[45]);
assert.deepEqual(heartLegal([11,15,45],[],3,false),[11,45]);
assert.equal(heartWinner([{card:15,who:1},{card:13,who:2},{card:0,who:0}]).who,2);

const b=Array(225).fill(0);
for(let i=13;i<18;i++)b[i]=1;
assert.equal(fiveLine(b,14).length,0);
for(const step of [1,14,15,16]){
  b.fill(0);
  for(let j=0;j<4;j++)b[112+step*j]=1;
  assert([112-step,112+4*step].includes(bestFive(b,-1,true)));
  assert([112-step,112+4*step].includes(bestFive(b,1,true)));
  b[112+4*step]=1;assert.equal(fiveLine(b,112).length,5);
}
const rev=Array(64).fill(0);rev[27]=rev[36]=-1;rev[28]=rev[35]=1;
assert.deepEqual(reversiMoves(rev,1).map(m=>m.p),[19,26,37,44]);
const r=afterFlip(rev,reversiMoves(rev,1)[0],1);
assert.equal(r[27],1);assert.equal(sum(r),3);
const surround=Array(64).fill(0);
for(const [dx,dy] of directions8){
  surround[stepStone(27,dx,dy,8)]=-1;surround[stepStone(27,dx*2,dy*2,8)]=1;
}
assert.equal(reversiMoves(surround,1).find(m=>m.p===27).flips.length,8);

const t=makePatience('freecell');
assert.deepEqual(t.cols.map(k=>t.piles[k].length),[7,7,7,7,6,6,6,6]);
assert.equal(patienceLimit(t,'t1'),5);
t.piles.t2=[];assert.equal(patienceLimit(t,'t1'),10);assert.equal(patienceLimit(t,'t2'),5);
t.piles.t0=[7,19,5,17,3,15];t.piles.t1=[21];
assert(patienceAllowed(t,'t0:0','t1'));assert(!patienceAllowed(t,'t0:0','t2'));
assert(!patienceAllowed(t,'t0:1','r0'));
t.piles.t2=[31];assert(!patienceAllowed(t,'t0:0','t1'));
assert(!patienceSequence([5,4,3],false));assert(patienceSequence([5,4,3],true));
assert(!patienceSequence([5,17,3],true));
assert(!patienceSequence([0,12],false));
const k=makePatience('klondike',3);
assert.equal(k.stock.length,24);
assert.equal(patienceSource(k,'t1:0').length,0);
const order=k.stock.slice();
for(let i=0;i<8;i++)assert(patienceDraw(k));
assert(!k.stock.length);assert(patienceDraw(k));assert.deepEqual(order,k.stock);
k.piles.t0=[];k.piles.t1=[11];k.down.t1=0;assert(!patienceAllowed(k,'t1','t0'));
k.piles.t1=[12];assert(patienceAllowed(k,'t1','t0'));
const sp=makePatience('spider',4);sp.piles.t1=[];
assert(!patienceDraw(sp));assert.equal(sp.stock.length,50);

// Use complete, deliberately ordered deals. No changes to the board after play begins.
function checkDeck(s){
  const all=[...s.stock,...Object.values(s.piles).flat()];
  for(const symbol of s.sets)all.push(...range(13).map(n=>13*symbol+n));
  const full=s.kind==='spider'?range(104).map(i=>i%(13*s.level)):range(52);
  const sort=(x,y)=>x-y;
  assert.deepEqual(all.sort(sort),full.sort(sort));
  for(const key of s.cols){
    assert(s.down[key]>=0&&s.down[key]<=Math.max(0,s.piles[key].length-1));
  }
}
function playDeal(kind,level){
  const s=makePatience(kind,level);
  let next=0;
  for(const key of s.cols)s.piles[key]=s.piles[key].map(()=>next++).reverse();
  const stock=[];
  while(next<52){
    const n=Math.min(level,52-next);stock.push(...range(n).map(()=>next++).reverse());
  }
  s.stock=stock.reverse();checkDeck(s);
  assert(patienceAuto(s));
  while(s.stock.length){assert(patienceDraw(s));assert(patienceAuto(s));checkDeck(s)}
  assert(patienceComplete(s));checkDeck(s);
}
playDeal('freecell',1);playDeal('klondike',1);playDeal('klondike',3);
function spiderDeal(level){
  // Build the deal backwards from a series of legal single-card moves.
  const s=makePatience('spider',level),moves=[],rows=range(10).map(i=>Array(i<4?11:10));
  const left=rows.map(r=>r.length);
  for(let set=0;set<8;set++){
    const dest=set===7?9:0;
    function donor(){
      const i=left.findLastIndex((n,i)=>n>0&&i!==dest);
      assert(i>=0);return i;
    }
    for(let r=12;r>=0;r--){
      const from=r===12&&set<7?0:donor();
      rows[from][--left[from]]=set%level*13+r;
      if(from!==dest)moves.push([from,dest]);
    }
  }
  s.cols.forEach((key,i)=>s.piles[key]=rows[i].slice(0,-5));
  s.stock=range(5).flatMap(j=>rows.map(r=>r.at(j-5))).reverse();
  checkDeck(s);
  for(let j=0;j<5;j++){assert(patienceDraw(s));checkDeck(s)}
  for(const [from,to] of moves){assert(patienceMove(s,'t'+from,'t'+to));checkDeck(s)}
  assert(patienceComplete(s));
}
[1,2,4].forEach(spiderDeal);
for(const [kind,levels] of [['freecell',[1]],['klondike',[1,3]],['spider',[1,2,4]]]){
  for(const level of levels)for(let test=0;test<5;test++){
    const s=makePatience(kind,level);
    for(let i=0;i<60;i++){
      checkDeck(s);
      const src=pick([...s.cols,...s.cells,'w']),targets=patienceTargets(s,src);
      if(targets.length)assert(patienceMove(s,src,pick(targets)));
      else{
        const m=patienceHint(s);
        if(!m)break;
        if(m.src==='stock')assert(patienceDraw(s));else assert(patienceMove(s,m.src,m.to));
      }
    }
    checkDeck(s);
  }
}
console.log('Solitaire: 6 full clears + 30 seeded deals. Rule checks passed.');
`);
for(const id of ['hearts','reversi','gomoku']){
  for(let n=0;n<8;n++){
    callback=null;
    const g=run(`current={id:'${id}'};game=games[current.id]();game.start();game`);
    if(id!=='hearts'&&n>1)g.act('easy');
    for(let i=0;i<10000&&!g.ended;i++){
      if(callback){const fn=callback;callback=null;fn();continue}
      const actions=[...field.innerHTML.matchAll(/<button[^>]+>/g)]
        .map(x=>x[0]).filter(x=>!x.includes('disabled')).map(x=>x.match(/data-act="([^"]+)"/)[1]);
      const cards=actions.filter(x=>/^(put|c)\d+$/.test(x));
      const act=actions.find(x=>['next','play','pass'].includes(x))||
        (field.innerHTML.includes('3枚を交換')?cards.at(-1-Number(field.innerHTML.match(/3枚を交換.([0-3])/)[1])):cards[Math.floor(random()*cards.length)]);
      assert(act,id+': stalled');g.act(act);
    }
    assert(g.ended,id+': failed to finish');
  }
  console.log(id,'8 full matches OK');
}
