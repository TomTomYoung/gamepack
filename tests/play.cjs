// No browser dependencies. Drive the same event handlers and CPU callbacks as the UI.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const {join} = require('node:path');
const root=join(__dirname,'..');
const scripts=['kit.js','games/card-rules.js','games/cards.js','games/bridge.js','games/board.js','games/koi.js','games/sports.js'];
let seed=433;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const box={assert,console,Math:Object.create(Math),performance:{now:()=>0}};
box.Math.random=random;
const noop=()=>{};
const ink=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]||noop});
const canvas={getContext:()=>ink,focus:noop,getBoundingClientRect:()=>({left:0,top:0,width:900,height:480})};
const output={},dialog={addEventListener:noop,showModal:noop};
const dom={'#field':output,'#dialog':dialog,'#sport':canvas};
let todo,frame;
Object.assign(box,{
  window:{},addEventListener:noop,removeEventListener:noop,
  requestAnimationFrame:f=>{frame=f},cancelAnimationFrame:noop,
  document:{querySelector:s=>dom[s]??(dom[s]={}),querySelectorAll:()=>[],addEventListener:noop,removeEventListener:noop},
  setTimeout:f=>{todo=f},clearTimeout:()=>{todo=null}
});
const ctx=vm.createContext(box);
const run=s=>vm.runInContext(s,ctx);
scripts.push('games/freecell-graph.js','games/freecell-court.js','games/freecell-deck.js');
for(const f of scripts)run(fs.readFileSync(join(root,f),'utf8'));
run(`
assert.equal(diceScores([1,2,3,4,5])[10],30);
assert.equal(diceScores([1,2,2,3,4])[9],15);
assert.equal(diceScores([2,2,2,2,2])[11],50);
assert.equal(diceScores([3,3,3,5,5])[8],19);
assert.equal(bridgeSet([6]),true);
assert.equal(bridgeSet([5,7]),false);
assert.equal(bridgeSet([9,10,11]),true);
assert.equal(bridgeSet([12,13,14]),false);
assert.equal(bridgeSet([0,13,26]),true);
assert.equal(hanaPoints([8,28,32]),10);
assert.equal(hanaPoints(lights),10);
assert.equal(hanaPoints([0,8,40]),0);
assert.equal(hanaPoints([0,8,28,40]),7);
assert.equal(hanaPoints([20,24,36]),5);
const testBoard=Array(81).fill(0);
testBoard[39]=testBoard[67]=1;testBoard[49]=testBoard[58]=-1;
assert.equal(movePiece(testBoard,39,40).hits.length,2);
assert.equal(neighborCell(8,1),-1);
testBoard.fill(0);testBoard[0]=-1;testBoard[1]=testBoard[10]=1;
assert.equal(movePiece(testBoard,10,9).hits[0],0);
`);
function start(id){
  todo=null;
  return run(`current={id:"${id}"};game=games[current.id]();game.start();game`);
}
for(const id of ['sevens','memory','oldmaid','blackjack','pageone','bridge','yacht','hasami','koi']){
  const count=id==='hasami'?6:40;
  for(let n=0;n<count;n++){
    const g=start(id);
    for(let k=0;k<3000&&!g.ended;k++){
      if(todo){let fn=todo;todo=null;fn();continue}
      const html=output.innerHTML;
      assert(!/NaN|undefined/.test(html),id+' invalid number or card');
      const buttons=[...html.matchAll(/<button[^>]+>/g)].map(m=>m[0]).filter(s=>!s.includes('disabled'));
      const find=filter=>buttons.filter(b=>filter.test(b)).map(b=>b.match(/data-act="([^"]+)"/)?.[1]);
      const options=find(/data-act/),pick=a=>a[Math.floor(random()*a.length)];
      let act=pick(options);
      switch(id){
        case 'pageone':act=options.includes('say')?'say':act;break;
        case 'sevens':act=pick(find(/data-act="c/))||'pass';break;
        case 'blackjack':if(options.includes('deal'))act='deal';break;
        case 'yacht':act=options.includes('roll')?'roll':pick(find(/data-act="row/));break;
        case 'hasami':act=pick(find(/ move/))||act;break;
        case 'bridge':
          act=pick(find(/data-act="call/))||options.find(x=>['draw','meld','discard'].includes(x))||pick(find(/data-act="c\d/));break;
        case 'koi':act=pick(find(/data-act="(?!view)/));break;
      }
      assert(options.includes(act),id+' stalled '+JSON.stringify(options));g.act(act);
    }
    assert(g.ended,id+' did not end');
  }
  console.log(id,count,'matches OK');
}
for(const id of ['volley','hockey']){
  for(let n=0;n<5;n++){
    const g=start(id);g.act('start');
    for(let t=0;t<360000&&!g.ended;t+=50){
      if(t%300===0){
        canvas.onpointermove({clientX:60+random()*350,clientY:80+random()*340});
        if(id==='volley'&&random()<.25)g.act('jump');
      }
      frame(t);
    }
    assert(g.ended,id+' no result '+dom['#points'].textContent);g.destroy();
  }
  console.log(id,5,'matches OK');
}
