"use strict";
const heartValue = c => rank(c)===0?14:rank(c)+1;
const heartCost = c => c===11?13:suit(c)===1?1:0;
const spadeQueen=11,clubTwo=40;
function heartLegal(hand,trick,index,broken){
  if(!trick.length){
    if(index===0)return [clubTwo];
    const others=hand.filter(c=>suit(c)!==1);
    return !broken&&others.length?others:hand;
  }
  const follow=hand.filter(c=>suit(c)===suit(trick[0].card));
  if(follow.length)return follow;
  const safe=hand.filter(c=>!heartCost(c));
  return !index&&safe.length?safe:hand;
}
function heartWinner(trick){
  const lead=suit(trick[0].card);
  return trick.reduce((top,x)=>suit(x.card)===lead&&heartValue(x.card)>heartValue(top.card)?x:top);
}
function heartRound(penalties){
  return penalties.includes(26)?penalties.map(p=>p===26?0:26):penalties.slice();
}
function heartRisk(c){
  if(c===spadeQueen)return 60;
  if(suit(c)===0&&heartValue(c)>12)return 35+heartValue(c);
  return heartValue(c)+(suit(c)===1?3:0);
}
function heartsCPU(legal,table){
  const sorted=legal.slice().sort((a,b)=>heartRisk(b)-heartRisk(a));
  if(!table.length)return sorted.at(-1);
  if(suit(table[0].card)!==suit(sorted[0]))return sorted[0];
  const high=heartValue(heartWinner(table).card);
  const low=sorted.filter(c=>heartValue(c)<high);
  if(low.includes(spadeQueen))return spadeQueen;
  if(table.length===3&&table.every(x=>!heartCost(x.card))&&suit(sorted[0])!==1){
    return sorted.find(c=>c!==spadeQueen)??sorted[0];
  }
  return low[0]??sorted.at(-1);
}
games.hearts=()=>{
  const passOrder=[1,3,2,0],directions=['左のソラ','右のハナ','向かいのレン','交換なし'];
  const scores=[0,0,0,0],last=[];
  let round=0,idx=0,hands,trick,points,phase,turn,chosen,received,broken,summary,latest;
  function sortHand(a){return a.sort((x,y)=>suit(x)-suit(y)||heartValue(x)-heartValue(y))}
  function newRound(){
    hands=deal(4,13).map(sortHand);points=[0,0,0,0];trick=[];idx=0;
    received=[];broken=false;chosen=[];latest='';last.length=0;
    if(passOrder[round%4]===0){startTricks();return}
    phase='pass';turn=0;draw();
  }
  function exchange(){
    const offset=passOrder[round%4];
    const give=hands.map((h,i)=>i?h.slice().sort((a,b)=>heartRisk(b)-heartRisk(a)).slice(0,3):chosen.slice());
    give.forEach((a,i)=>a.forEach(c=>take(hands[i],c)));
    give.forEach((a,i)=>hands[(i+offset)%4].push(...a));
    hands.forEach(sortHand);received=give[4-offset];chosen=[];
    phase='received';draw();
  }
  function startTricks(){
    turn=hands.findIndex(h=>h.includes(clubTwo));received=[];
    phase='play';advance();
  }
  function legal(){return heartLegal(hands[turn],trick,idx,broken)}
  function basket(a){
    return `<div class="trickcards">${a.map(x=>`<div>${card(x.card)}${players[x.who]}</div>`).join('')}</div>`;
  }
  function draw(){
    const me=phase==='play'&&turn===0,passing=phase==='pass';
    const playable=me?legal():[];
    const stage=`<div class="heart-info"><b>第 ${round+1} 局　${Math.min(13,idx+1)} / 13 回</b>
      <span>${broken?'♥ 解禁':'♥ 未解禁'}</span>${btn('previous','前の4枚',last.length>0)}</div>`;
    let middle='',controls='',msg='';
    if(passing||phase==='received'){
      const got=phase==='received',a=got?received:chosen;
      middle=`<div class="trickcards">${range(3).map(i=>a[i]===undefined?'<span class="empty">＋</span>':card(a[i],got?'':'c'+a[i])).join('')}</div>`;
      msg=got?'受け取った3枚です。♣2を持つ人から始めます':directions[round%4]+' に渡す3枚を選びます';
      controls=got?mainBtn('play','対局を始める'):mainBtn('pass','3枚を交換　'+chosen.length+' / 3',chosen.length===3);
    }else if(phase==='score'){
      const delta=heartRound(points);
      middle=`<div class="heart-result">${players.map((name,i)=>`<div>${name}<b>＋${delta[i]} 点</b></div>`).join('')}</div>`;
      msg=summary;controls=mainBtn('next','次の局へ');
    }else{
      const vis=range(4).map(i=>trick.find(x=>x.who===i));
      middle=`<div class="trickcards">${vis.map((x,i)=>`<div class="${phase==='scoring'&&turn===i?'took':''}">${x?card(x.card):'<span class="empty">・</span>'}${players[i]}</div>`).join('')}</div>`;
      msg=phase==='scoring'?latest:me?(!idx&&!trick.length?'♣2 を出します':trick.length?suits[suit(trick[0].card)]+' に合わせます。なければ明るい札を選べます':'あなたが最初の札を出します'):players[turn]+' が考えています';
    }
    render(stage+seats(scores.map((n,i)=>n+'点'+(phase==='score'?'':'（＋'+points[i]+'）')),phase==='score'?-1:turn)+
      `<div class="heart-table">${middle}</div>`+line(msg)+
      hand(hands[0],c=>passing&&(chosen.length<3||chosen.includes(c))||playable.includes(c),phase==='received'?received:chosen)+
      (controls?ops(controls):'')+`<p>♥ は1点ずつ、♠Q は13点。失点の少ない人が勝ち。</p>`);
  }
  function advance(){
    draw();
    if(turn)later(()=>play(heartsCPU(legal(),trick)),400);
  }
  function play(c){
    if(!legal().includes(c))return;
    take(hands[turn],c);
    if(suit(c)===1)broken=true;
    trick.push({who:turn,card:c});
    if(trick.length<4){turn=(turn+1)%4;advance();return}
    const top=heartWinner(trick),cost=sum(trick.map(x=>heartCost(x.card)));
    turn=top.who;points[turn]+=cost;
    latest=players[turn]+' が '+nameCard(top.card)+' で取りました　＋'+cost+'点';
    last.splice(0,last.length,...trick);
    phase='scoring';draw();beep(cost?190:640);
    later(()=>{
      idx++;trick=[];
      if(idx<13){phase='play';advance();return}
      const delta=heartRound(points);
      delta.forEach((x,i)=>scores[i]+=x);
      summary=points.includes(26)?players[points.indexOf(26)]+' が全て獲得。ほかの3人に26点ずつ':'第 '+(round+1)+' 局終了。合計失点が100点に達すると終了です。';
      phase='score';draw();
      if(Math.max(...scores)>=100){
        const winners=players.filter((_,i)=>scores[i]===Math.min(...scores));
        finish(winners.join('・')+' の勝ち',players.map((n,i)=>n+'　'+scores[i]+'点').join('<br>'),winners.includes(players[0]));
      }
    },1150);
  }
  function act(s){
    if(s==='previous'&&last.length){show('前の4枚',basket(last)+line(latest));return}
    if(phase==='pass'){
      if(s==='pass'){if(chosen.length===3)exchange();return}
      const c=+s.slice(1);
      if(chosen.includes(c))take(chosen,c);
      else if(chosen.length<3&&hands[0].includes(c))chosen.push(c);
      draw();
    }else if(phase==='received'&&s==='play')startTricks();
    else if(phase==='play'&&!turn&&s[0]==='c')play(+s.slice(1));
    else if(phase==='score'&&s==='next'){round++;newRound()}
  }
  return {start:newRound,act,rules:`<p>4人で13枚ずつ配ります。手札から3枚を交換し、渡す方向は左、右、向かい、交換なしの順に巡ります。</p>
    <p>最初は♣2から。その後は最初の札と同じマークを出します。なければ別のマークを出せます。最初の回は他に出せる札があれば♥や♠Qを捨てられません。誰かが♥を出すまでは、手札が全部♥の場合を除き、♥から始められません。</p>
    <p>最初のマークで一番強い札（Aが最強、2が最弱）を出した人が4枚を取り、次の最初の札を出します。♥は各1点、♠Qは13点の失点。1人で26点分を全部集めると、その人は0点、ほかの全員が26点です。</p>
    <p>誰かが通算100点以上になった局で終了。失点が最も少ない人の勝ちです。上段は通算と、括弧内に今の局で取った札の点数を表示します。</p>`};
};
