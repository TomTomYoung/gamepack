// Run without a browser using the production rule engine and user-facing handlers.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {join}=require('node:path');
let seed=113,callback;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const noop=()=>{},field={},dialog={addEventListener:noop,showModal:noop};
const ctx=vm.createContext({
  console,assert,Math:Object.assign(Object.create(Math),{random}),
  window:{},document:{querySelector:q=>q==='#dialog'?dialog:q==='#field'?field:null,addEventListener:noop},
  setTimeout:f=>callback=f,clearTimeout:()=>callback=null
});
const run=s=>vm.runInContext(s,ctx);
for(const path of ['kit.js','games/card-rules.js','games/cards.js','games/freecell-graph.js','games/freecell-court.js','games/freecell-deck.js','games/daifugo.js']){
  run(fs.readFileSync(join(__dirname,'..',path),'utf8'));
}
run(`
function exact(a,t=null,rev=false,opening=false){
  return dfMoves(a,t,rev,opening).find(m=>m.cards.length===a.length);
}
assert.equal(dfRank(2),0);assert.equal(dfRank(0),11);assert.equal(dfRank(1),12);
assert(!exact([2],null,false,true));assert(exact([2,28],null,false,true));
assert(exact([3],exact([2])));assert(!exact([3],exact([2]),true));
assert(exact([2],exact([3]),true));assert(!exact([3],exact([16])));
assert(exact([52],exact([1])));assert(exact([52],exact([2]),true));
assert(!exact([15],exact([52])));assert.equal(exact([2],exact([52]),true).cut,'♠3返し');
assert(!exact([52],exact([3,16])));assert(exact([4,52],exact([3,16])));
assert(!exact([2,15,28,41,52]));assert(!exact([3,5,52]));
assert(exact([2,3,4]).run);assert(exact([12,0,1]).run);assert(!exact([0,1,2]));
assert(!exact([2,3,17]));assert(!exact([3,16,29],exact([2,3,4])));
assert(!exact([3,4,5],exact([2,15,28])));assert(exact([3,4,5],exact([2,3,4])));
assert(exact([2,3,4],exact([3,4,5]),true));assert(!exact([2,3,4,5]).flip);
assert(exact([3,4,5,6,7]).flip);assert(exact([3,16,29,52]).flip);
assert.equal(exact([7,20,33,46]).cut,'8切り');
function scenario(hands){
  return {...dfDeal(),hands,turn:0,opening:false};
}
{
  const t=scenario([[7,20,33,46,2],[9],[0],[1]]);
  dfPlay(t,exact([7,20,33,46]));assert(t.rev);assert(t.clear);assert.equal(t.turn,0);
  dfClear(t);assert(t.rev);assert.equal(t.table,null);
  const u=scenario([[4,17,30,43,9],[3,16,29,42,2],[0],[1]]);
  dfPlay(u,exact([4,17,30,43]));assert(u.rev);assert.equal(u.turn,1);
  dfPlay(u,dfLegal(u)[0]);assert(!u.rev);
}
{
  const t=scenario([[3],[1,5],[6],[8,9]]);
  dfPlay(t,exact([3]));assert.equal(t.out[0],0);assert.equal(t.turn,1);
  dfPlay(t,null);dfPlay(t,exact([6]));dfPlay(t,null);
  assert(t.clear);assert.equal(t.turn,3);dfClear(t);assert(!t.passed.size);
  dfPlay(t,exact([8]));assert.equal(t.turn,1);
  dfPlay(t,null);assert.equal(t.turn,3);assert(t.clear);
}
{
  const t=scenario([[2,7],[1],[0],[3,9]]);
  dfPlay(t,exact([2]));dfPlay(t,null);dfPlay(t,exact([0]));dfPlay(t,null);
  assert.equal(t.turn,0);assert(!t.clear);dfPlay(t,null);
  assert.equal(t.turn,3);assert(t.clear);
}
const seen={revolutions:0,counters:0,cuts:0,runs:0,passes:0};
for(let match=0;match<120;match++){
  let prev=[];
  for(let n=0;n<3;n++){
    const s=dfDeal(prev),used=[];
    assert(!s.rev);assert.equal(s.opening,n===0);
    if(n){
      assert.equal(s.turn,prev[3]);
      const gifts=dfGifts(s.hands,prev);
      for(let k=0;k<4;k++){
        const i=prev[k],h=s.hands[i],g=gifts[i];
        assert.equal(g.length,k===0||k===3?2:1);
        if(k>=2)assert.deepEqual(g,h.slice(-g.length));
      }
      const after=dfExchange(s.hands,prev,gifts);
      for(let k=0;k<4;k++){
        const i=prev[k];
        assert.equal(after[i].length,s.hands[i].length);
        assert(gifts[prev[3-k]].every(c=>after[i].includes(c)));
      }
      s.hands=after;
    }else assert(s.hands[s.turn].includes(dfDiamond3));
    let actions=0;
    while(s.out.length<4){
      assert(++actions<240);
      assert(s.hands[s.turn].length&&!s.passed.has(s.turn));
      const moves=dfLegal(s),m=match%2?pick(moves):dfChoice(s.hands[s.turn],moves,s.rev,false);
      if(!m){assert(s.table);seen.passes++}
      else{
        if(m.flip)seen.revolutions++;
        if(m.run)seen.runs++;
        if(m.cut==='8切り')seen.cuts++;
        if(m.cut==='♠3返し')seen.counters++;
        if(s.opening)assert(m.cards.includes(dfDiamond3));
        if(s.table){assert.equal(m.run,s.table.run);assert.equal(m.cards.length,s.table.cards.length)}
        used.push(...m.cards);
      }
      dfPlay(s,m);
      const all=s.hands.flat().concat(used);
      assert.equal(all.length,53);assert.equal(new Set(all).size,53);
      if(s.clear)dfClear(s);
    }
    assert.equal(new Set(s.out).size,4);
    assert(s.out.slice(0,3).every(i=>s.hands[i].length===0));
    assert(s.hands[s.out[3]].length>0);prev=s.out;
  }
}
console.log('360 rounds OK',seen);
`);
for(let k=0;k<20;k++){
  callback=null;
  const g=run('current={id:"daifugo"};game=games.daifugo();game.start();game');
  let deals=0;
  for(let j=0;j<1100&&!g.ended;j++){
    const html=field.innerHTML;
    assert(!/NaN|undefined|Infinity/.test(html));
    if(callback){const f=callback;callback=null;f();continue}
    const commands=[...html.matchAll(/<button[^>]+>/g)].filter(m=>!m[0].includes('disabled')).map(m=>m[0].match(/data-act="([^"]+)"/)[1]);
    const cmd=['next','trade','play','hint','pass'].find(c=>commands.includes(c));
    assert(cmd,html);if(cmd==='trade')deals++;
    g.act(cmd);
  }
  assert(g.ended);assert.equal(deals,2);assert.match(g.result.title,/総合優勝/);
}
console.log('20 complete three-round games through the UI handlers OK');
