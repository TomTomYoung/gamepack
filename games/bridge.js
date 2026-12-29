"use strict";
// Each set has either a single rank or consecutive numbers in one suit.
function bridgeSet(cards){
  const a=[...cards].sort((a,b)=>a-b);
  if(!a.length)return false;
  if(a.every(c=>rank(c)===rank(a[0])))return a.length>=3||rank(a[0])===6;
  return a.length>=3&&suit(a[0])===suit(a.at(-1))&&a.at(-1)-a[0]===a.length-1;
}
function bridgeCombos(hand){
  const result=[];
  for(let mask=1;mask<(1<<hand.length);mask++){
    const a=hand.filter((_,i)=>mask&(1<<i));
    if(bridgeSet(a))result.push(a);
  }
  return result;
}
games.bridge=()=>{
  const stock=deck(),hands=deal(2,7,stock),pile=[stock.pop()],sets=[],opened=[false,false];
  const cost=c=>rank(c)===6?20:Math.min(10,rank(c)+1);
  let phase='draw',sel=[],msg='山札を引くか、捨て札を使って組を作ります',turn=0;
  const combos=()=>bridgeCombos(hands[turn]);
  const calls=()=>bridgeCombos([...hands[turn],pile.at(-1)]).filter(a=>a.length>=3&&a.includes(pile.at(-1)));
  const extend=(i,a)=>opened[turn]&&a.length>0&&bridgeSet([...sets[i].cards,...a]);
  function draw(){
    const taking=!turn&&phase==='draw',playing=!turn&&phase==='play',choices=taking?calls():[];
    const valid=bridgeSet(sel), targets=sets.map((x,i)=>i).filter(i=>playing&&extend(i,sel));
    let tips=msg;
    if(playing)tips=sel.length?valid?'組にできます'+(sel.length===1?'。7は単独で出せます':''):targets.length?'追加する組を選んでください':sel.length===1?'この札を捨てるか、組む札を選びます':'同じ数字か、同じマークの連番を選びます':'組を作るか、最後に捨てる1枚を選びます';
    render(seats(hands.map((h,i)=>h.length+'枚'+(opened[i]?' ・ 公開済み':'')),turn)+
      `<div class="bridgecenter"><div class="stock">${card(-1,taking?'draw':'','','山札を引く')}山札 ${stock.length}</div>
      <div class="stock">${pile.length?card(pile.at(-1)):'<span class="empty">―</span>'}捨て札</div>
      <div class="sets">${sets.map((x,i)=>`<button class="meld" data-act="extend${i}" ${targets.includes(i)?'':'disabled'} aria-label="${players[x.owner]} ${x.cards.map(nameCard).join(' ')}${targets.includes(i)?' に付ける':''}">${players[x.owner]}${targets.includes(i)?' ＋':''}<span class="meld-cards">${x.cards.map(c=>card(c)).join('')}</span></button>`).join('')||'公開した組がここに並びます'}</div></div>`+
      line(tips)+(taking?ops(mainBtn('draw','山札を引く'),...choices.map((a,i)=>btn('call'+i,'拾う '+a.map(nameCard).join(' ')))):playing?
      ops(mainBtn('meld','組を出す',valid),btn('discard','1枚捨てる',sel.length===1),btn('clear','選択解除',sel.length>0)):'')+
      hand(hands[0],()=>playing,sel));
  }
  function put(cards,target=-1){
    const h=hands[turn];
    if(target<0){sets.push({cards:[],owner:turn});target=sets.length-1;opened[turn]=true}
    for(const c of cards)sets[target].cards.push(take(h,c));
    sets[target].cards.sort((a,b)=>a-b);sel=[];
  }
  function call(a){
    hands[turn].push(pile.pop());put(a);
  }
  function check(){
    if(hands[turn].length)return false;
    phase='end';msg=players[turn]+' が上がりました';draw();
    const left=hands[1-turn];
    finish(players[turn]+' の勝ち',`相手の残り札　${left.map(nameCard).join(' ')}<br>${sum(left.map(cost))}点差`,!turn);return true;
  }
  function discard(c){
    if(!hands[turn].includes(c))return;
    pile.push(take(hands[turn],c));sel=[];
    if(check())return;
    if(!stock.length){
      phase='end';draw();
      const [a,b]=hands.map(h=>sum(h.map(cost)));
      finish(a===b?'引き分け':players[+(a>b)]+' の勝ち',`山札終了。残りの失点はあなた ${a} 点、ソラ ${b} 点です。`,a<b);return;
    }
    turn=1-turn;phase='draw';msg=turn?'ソラが考えています':'ソラが '+nameCard(c)+' を捨てました';draw();
    if(turn)later(cpu,650);
  }
  function cpu(){
    const options=calls().sort((a,b)=>b.length-a.length),h=hands[1];
    if(options.length)call(options[0]);else h.push(stock.pop());
    if(check())return;
    for(;;){
      const a=combos().sort((a,b)=>b.length-a.length)[0];
      if(a)put(a);
      else{
        const t=h.find(c=>sets.some((_,i)=>extend(i,[c])));if(t===undefined)break;
        put([t],sets.findIndex((_,i)=>extend(i,[t])));
      }
      if(check())return;
    }
    function value(c){
      return h.filter(x=>x!==c&&(rank(x)===rank(c)||(suit(x)===suit(c)&&Math.abs(c-x)<=2))).length*15-cost(c);
    }
    discard(h.slice().sort((a,b)=>value(a)-value(b))[0]);
  }
  function act(s){
    if(turn)return;
    const h=hands[0];
    if(phase==='draw'){
      if(s==='draw')h.push(stock.pop());
      else if(s.startsWith('call')){call(calls()[+s.slice(4)]);if(check())return}
      else return;
      h.sort((a,b)=>a-b);phase='play';
    }else if(s==='clear')sel=[];
    else if(s==='discard'&&sel.length===1){discard(sel[0]);return}
    else if(s==='meld'&&bridgeSet(sel))put(sel);
    else if(s.startsWith('extend')&&extend(+s.slice(6),sel))put(sel,+s.slice(6));
    else if(/^c\d+$/.test(s)){const c=+s.slice(1);if(sel.includes(c))take(sel,c);else sel.push(c)}
    if(!check())draw();
  }
  return {start:draw,act,rules:`<p>2人で7枚ずつ配り、先に手札をなくせば勝ち。山札を1枚引き、組を何回でも出し、最後に1枚捨てます。組で上がっても構いません。</p>
  <p>同じ数字を3枚以上、または同じマークの連番を3枚以上選んで「組を出す」。Aは1のみ。7は1枚でも2枚でも出せます。</p>
  <p>一度組を出せば、どちらの組にも付け足せます。追加する手札を選んでから、光った組を押してください。直前の捨て札で3枚以上の組ができるときは、山札の代わりに拾って公開できます。</p>
  <p>山切れは手札の失点が少ない方が勝ち。7は20点、絵札は10点、他は数字どおり。ジョーカーなし。</p>`};
};
