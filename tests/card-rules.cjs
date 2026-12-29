const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {join}=require('node:path');
const noop=()=>{},field={},dialog={addEventListener:noop,showModal:noop},settings={};
let seed=27,timer;
const ctx=vm.createContext({console,assert,settings,window:{},
  Math:Object.assign(Object.create(Math),{random:()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}),
  localStorage:{getItem:k=>JSON.stringify(settings[k]),setItem:noop},
  setTimeout:f=>timer=f,clearTimeout:()=>timer=null,
  document:{querySelector:q=>q==='#dialog'?dialog:q==='#field'?field:null,addEventListener:noop}});
const run=code=>vm.runInContext(code,ctx);
for(const file of ['kit.js','games/card-rules.js','games/cards.js','games/freecell-graph.js','games/freecell-court.js','games/freecell-deck.js','games/daifugo.js']){
  run(fs.readFileSync(join(__dirname,'..',file),'utf8'));
}
run(`
function table(hands,overrides={},previous=[]){
  const r={...dfBase,...overrides};
  return {...dfDeal(previous,null,r),hands,turn:0,opening:false};
}
function select(s,...a){
  const m=dfLegal(s).find(m=>m.cards.length===a.length&&a.every(c=>m.cards.includes(c)));
  assert(m,'unplayable '+a);
  dfPlay(s,m);
}
{
 const s=table([[2,9],[3,11],[4,5,17],[6,0]],{lock:1,step:true});
 select(s,2);select(s,3);
 assert.equal(s.lock,1);assert(s.step);
 assert.deepEqual(dfLegal(s).map(x=>x.cards),[[4]]);
 dfClear(s);assert(!s.lock&&!s.step);
}
{
 const s=table([[2,15,9],[3,29,10],[4,43,17,30],[6]],{lock:2});
 select(s,2,15);select(s,3,29);
 assert.equal(s.lock,1);assert(dfLegal(s).every(m=>m.cards.includes(4)));
}
{
 const s=table([[10,2],[5,11],[4,6],[0,3]],{back:true});
 select(s,10);assert(dfReverse(s));assert.equal(dfLegal(s).length,1);
 dfClear(s);assert(!dfReverse(s));
 s.rev=true;s.turn=0;s.hands[0]=[10,2];select(s,10);assert(!dfReverse(s));dfClear(s);assert(dfReverse(s));
}
{
 const s=table([[7,2],[3,16,5],[29,42,6],[13,1]],{four:true});
 select(s,7);assert(s.response);assert.equal(s.turn,1);dfPlay(s,null);
 assert.equal(s.turn,2);select(s,29,42);assert.equal(s.turn,2);assert.equal(s.clear,'4止め');
 const t=table([[7,2],[3,16,5],[6],[1]],{four:true});
 select(t,7);dfPlay(t,null);assert.equal(t.turn,0);assert.equal(t.clear,'8切り');
}
{
 const s=table([[6,19,0],[14,1],[12],[2]],{give:3});
 select(s,6,19);assert(!dfResolve(s,[]));assert(!dfResolve(s,[2]));assert(dfResolve(s,[0]));
 assert(s.hands[1].includes(0));assert.equal(s.out[0],0);
 const t=table([[9,0],[12],[6],[2]],{drop:3,banEffect:true});
 select(t,9);dfResolve(t,[0]);assert.deepEqual(t.penalties,[0]);assert.deepEqual(t.discard,[0]);
}
{
 const s=table([[11,3],[16],[29,1],[42]],{bomb:1});
 select(s,11);assert(!dfResolve(s,13));assert(dfResolve(s,1));
 assert.deepEqual(s.out,[0,1,3,2]);assert.equal(s.discard.length,4);
}
{
 const t=table([[4],[7],[1,9],[3]],{fall:true,banCut:true},[3,2,0,1]);
 select(t,4);assert.deepEqual(t.fallen,[3]);select(t,7);
 assert.deepEqual(t.out,[0,2,3,1]);assert.deepEqual(t.penalties,[1]);
 const u=table([[7],[1],[6],[3]],{fall:true,banCut:true},[3,2,0,1]);
 select(u,7);assert.deepEqual(u.fallen,[]);
}
{
 const s=table([[4,17,0],[2],[3],[1]],{skip:2});
 select(s,4,17);assert.equal(s.turn,3);
 const t=table([[8,11],[4],[1],[13]],{nine:true});select(t,8);
 assert.equal(t.dir,-1);assert.equal(t.turn,3);
 const u=table([[3,13],[5],[6],[12]],{rejoin:true});select(u,3);dfPlay(u,null);select(u,6);
 assert.equal(u.passed.size,0);
}
{
 const all={...dfBase,jokers:2,big:true,runJoker:true,cut:1,coup:true,six:true,ambulance:true,sand:true};
 const M=a=>dfMoves(a,null,false,false,all).filter(m=>m.cards.length===a.length);
 assert.equal(M([52,53])[0].low,13);
 assert(M([2,15,28,41,52,53])[0].flip);
 assert.equal(M([4,52,53]).length,2);
 assert.equal(M([6,7,8])[0].cut,'');
 assert(M([8,21,34])[0].flip);assert(M([8,21])[0].cut);assert(M([5,18])[0].cut);
 assert(dfMoves([2,15,28],M([1])[0],false,false,all).some(m=>m.cut==='砂嵐'));
 assert(dfMoves([4,5,6,52],null,false,false,all).some(m=>m.run&&m.cards.join()==='4,52,6'));
}
function randomRules(id){
 const data={};
 for(const [k,,,v,choices] of cardSettings.schemas[id].fields)data[k]=choices?+pick(Object.keys(choices)):!!rand(2);
 return data;
}
console.log('settings',Object.entries(cardSettings.schemas).map(([id,g])=>[id,g.fields.length]));
const counts={give:0,drop:0,bomb:0,stop:0,penalties:0,fall:0};
for(let j=0;j<300;j++){
 const r=randomRules('daifugo'),s=dfDeal([1,0,3,2],null,r);
 const gifts=dfGifts(s.hands,s.previous,r);
 s.hands=dfExchange(s.hands,s.previous,gifts);dfFirst(s);
 let turns=0;
 while(s.turn!==-1){
  assert(++turns<=240);assert(!dfInactive(s,s.turn));assert(s.hands[s.turn].length);
  const options=dfLegal(s);
  if(s.response)counts.stop++;
  assert(s.table||options.length);
  const m=j%2?pick(options):dfChoice(s.hands[s.turn],options,dfReverse(s),false,r);
  dfPlay(s,m);
  while(s.queue.length){
   counts[s.queue[0].kind]++;
   assert(dfResolve(s,dfAutoEffect(s)));
  }
  if(s.clear)dfClear(s);
  const a=s.hands.flat().concat(s.discard,s.log.flatMap(e=>e.move?.cards??[]));
  assert.equal(a.length,52+r.jokers);assert.equal(new Set(a).size,a.length);
 }
 counts.penalties+=s.penalties.length;counts.fall+=s.fallen.length;
 assert.deepEqual(s.out.slice().sort(),[0,1,2,3]);
}
console.log('300 mixed rounds',counts);
`);
function start(id,data){
  timer=null;settings['gp1.rules.'+id]=data;
  return run('current={id:"'+id+'"};game=games[current.id]();game.start();game');
}
function drain(){
  while(timer){const f=timer;timer=null;f()}
}
const bj=(data,order)=>{
  ctx.order=order;
  run('deck=()=>order.slice()');
  const g=start('blackjack',{rounds:1,...data});g.act('deal');return g;
};
function has(cmd){return [...field.innerHTML.matchAll(/<button[^>]*>/g)].some(m=>!m[0].includes('disabled')&&m[0].includes('data-act="'+cmd+'"'))}
const chips=(g,n)=>{drain();assert.equal(g.result.record,'自己ベスト　'+n+'点')};
run('const originalDeck=deck');
chips(bj({payout:12},[0,9,8,10]),112);
chips(bj({},[0,9,13,10]),100);
for(const soft of [false,true]){
 const g=bj({soft},[7,9,0,5,2]);g.act('stand');chips(g,soft?90:110);
}
{
 const g=bj({insurance:true},[9,8,0,11]);assert(has('insure'));g.act('insure');chips(g,100);
 const h=bj({insurance:true},[0,9,13,2]);h.act('insure');chips(h,110);
 const t=bj({surrender:true},[9,5,12,8]);t.act('surrender');chips(t,95);
 const u=bj({charlie:true},[1,2,9,10,2,2,1]);u.act('hit');u.act('hit');u.act('hit');chips(u,110);
}
{
 const g=bj({split:2},[9,10,8,8]);assert(!has('split'));g.act('split');g.act('stand');chips(g,110);
 const h=bj({max:3,das:false},[4,17,9,8,7,8,4,3]);
 h.act('split');assert(!has('double'));assert(has('split'));h.act('split');assert(!has('split'));
 h.act('stand');h.act('stand');h.act('stand');chips(h,70);
}
run('deck=originalDeck');
for(const id of ['daifugo','oldmaid','blackjack']){
 for(let i=0;i<60;i++){
  const data=run('randomRules("'+id+'")');
  if(id==='daifugo')data.rounds=2;
  if(id==='oldmaid'){data.mode=i%3;data.count=2+Math.floor(i/3)%3}
  const g=start(id,data);
  for(let k=0;k<1600&&!g.ended;k++){
   assert(!/NaN|undefined|Infinity/.test(field.innerHTML));
   if(timer){const f=timer;timer=null;f();continue}
   const buttons=[...field.innerHTML.matchAll(/<button[^>]*data-act="([^"]+)"[^>]*>/g)].filter(m=>!m[0].includes('disabled')).map(m=>m[1]);
   const first=pattern=>buttons.find(a=>pattern.test(a));
   let cmd;
   if(id==='daifugo'){
    cmd=first(/^(next|trade|resolve|play|bomb3)$/)||first(/^hint$/)||first(/^pass$/);
    if(!cmd){
      const a=[...field.innerHTML.matchAll(/<button[^>]*aria-pressed="false"[^>]*data-act="(c[0-9]+)"/g)];
      cmd=a[0]?.[1]||first(/^none$/);
    }
   }else if(id==='oldmaid')cmd=first(/^p[0-9]/);
   else cmd=first(/^deal$/)||first(/^insure$/)||first(/^split$/)||first(/^double$/)||first(/^stand$/);
   assert(cmd,JSON.stringify([id,data,buttons]));g.act(cmd);
  }
  assert(g.ended,JSON.stringify([id,data]));assert(!/undefined|NaN/.test(g.result.title+g.result.detail));
 }
 console.log(id,'60 matches OK');
}
