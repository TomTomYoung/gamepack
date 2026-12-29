"use strict";
// Rank indices run from 3 (0) to 2 (12). A single Joker stays high during a revolution.
const dfJoker=52, dfSpade3=2, dfDiamond3=28;
const dfRank=c=>c===dfJoker?13:(rank(c)+11)%13;
const dfOrder=(a,b)=>dfRank(a)-dfRank(b)||a-b;
const dfRanks=['3','4','5','6','7','8','9','10','J','Q','K','A','2','JK'];
const dfTitles=['大富豪','富豪','貧民','大貧民'];
const dfPower=(n,rev)=>n===13?13:rev?12-n:n;
function dfMoves(cards,table,rev,opening=false){
  const moves=[],groups=range(13).map(()=>[]),runs=range(4).map(()=>[]);
  const joker=cards.includes(dfJoker);
  for(const c of cards){
    if(c===dfJoker)continue;
    groups[dfRank(c)].push(c);
    runs[suit(c)][dfRank(c)]=c;
  }
  function add(a,low,run=false){
    if(opening&&!a.includes(dfDiamond3))return;
    const counter=table?.low===13&&a.length===1&&a[0]===dfSpade3;
    if(table&&(table.run!==run||a.length!==table.cards.length||
        (!counter&&dfPower(low,rev)<=dfPower(table.low,rev))))return;
    moves.push({cards:a,low,run,cut:counter?'♠3返し':a.some(c=>dfRank(c)===5)?'8切り':'',
      flip:run?a.length>=5:a.length===4});
  }
  if(!table?.run){
    if(joker)add([dfJoker],13);
    for(const [n,group] of groups.entries()){
      // Different suit choices matter for runs and for retaining the spade three.
      for(let mask=1;mask<(1<<group.length);mask++){
        const a=group.filter((_,i)=>mask&(1<<i));
        add(a,n);
        if(joker&&a.length<4)add([...a,dfJoker],n);
      }
    }
  }
  if(!table||table.run){
    for(const row of runs){
      for(let i=0;i<row.length;i++){
        for(let j=i;j<row.length&&row[j]!==undefined;j++){
          if(j-i>=2)add(row.slice(i,j+1),i,true);
        }
      }
    }
  }
  return moves;
}
function dfChoice(hand,moves,rev,urgent){
  // Only our own cards and the opponents' visible counts inform this decision.
  const counts=range(14).map(n=>hand.filter(c=>dfRank(c)===n).length);
  function value(m){
    const a=m.cards,left=hand.filter(c=>!a.includes(c));
    if(!left.length)return 10000;
    const strength=dfPower(m.low,rev);
    const broken=left.filter(c=>counts[dfRank(c)]>1&&a.some(d=>dfRank(c)===dfRank(d))).length;
    const reversal=m.flip?sum(left.map(c=>dfPower(dfRank(c),!rev)-dfPower(dfRank(c),rev)))/left.length:0;
    const finisher=m.cut&&dfMoves(left,null,rev!==m.flip).some(x=>x.cards.length===left.length);
    return (finisher?500:0)+a.length*15+(m.cut?6:0)+reversal*2-broken*5+
      (urgent?strength*2:-strength)-(a.includes(dfJoker)&&!urgent?20:0)-(a.includes(dfSpade3)?2:0);
  }
  let top=-Infinity,best;
  for(const move of moves){
    const score=value(move);
    if(score>top){best=move;top=score}
  }
  return best;
}
function dfDeal(previous=[],stock=shuffle(range(53))){
  const hands=range(4).map(()=>[]),extra=rand(4);
  stock.forEach((c,i)=>hands[(i+extra)%4].push(c));
  hands.forEach(h=>h.sort(dfOrder));
  return {hands,turn:previous[3]??hands.findIndex(h=>h.includes(dfDiamond3)),opening:!previous.length,
    table:null,owner:-1,rev:false,passed:new Set(),out:[],log:[],clear:''};
}
function dfGifts(hands,previous){
  return hands.map((h,i)=>{
    const pos=previous.indexOf(i),n=pos===0||pos===3?2:1;
    return pos<2?h.slice(0,n):h.slice(-n);
  });
}
function dfExchange(hands,previous,gifts){
  // Commit both directions simultaneously so a received card cannot be handed back.
  return hands.map((h,i)=>{
    const partner=previous[3-previous.indexOf(i)];
    return h.filter(c=>!gifts[i].includes(c)).concat(gifts[partner]).sort(dfOrder);
  });
}
function dfLabel(m){
  if(m.run)return dfRanks[m.low]+'〜'+dfRanks[m.low+m.cards.length-1]+'の階段';
  return m.low===13?'ジョーカー':dfRanks[m.low]+(m.cards.length>1?'の'+m.cards.length+'枚組':'');
}
function dfLegal(s){return dfMoves(s.hands[s.turn],s.table,s.rev,s.opening)}
function dfNext(s,i,eligible){
  for(let k=1;k<=4;k++){
    const j=(i+k)%4;
    if(s.hands[j].length&&eligible(j))return j;
  }
  return -1;
}
function dfPlay(s,move){
  const i=s.turn;
  let event='';
  if(move){
    for(const c of move.cards)take(s.hands[i],c);
    s.owner=i;s.table=move;s.opening=false;
    if(move.flip){s.rev=!s.rev;event+=s.rev?' 革命！':' 革命返し！'}
    if(move.cut)event+=' '+move.cut;
    if(!s.hands[i].length){s.out.push(i);event+=' '+s.out.length+'位！'}
  }else{
    if(!s.table)return;
    s.passed.add(i);
  }
  s.log.unshift({i,move,event});
  if(s.out.length===3){
    s.out.push(s.hands.findIndex(h=>h.length));s.turn=-1;return;
  }
  const next=dfNext(s,i,j=>j!==s.owner&&!s.passed.has(j));
  if(next===-1||move?.cut){
    s.clear=move?.cut||'全員パス';
    // If the winner went out, lead passes to the next live seat, including a passer.
    s.turn=s.hands[s.owner].length?s.owner:dfNext(s,s.owner,()=>true);
  }else s.turn=next;
}
function dfClear(s){
  s.table=null;s.owner=-1;s.passed.clear();s.clear='';
}

games.daifugo=()=>{
  let s,phase,chosen,legal,gifts,previous=[],round=1,fast=false;
  const scores=[0,0,0,0],rounds=[];
  const myTurn=()=>phase==='play'&&s.turn===0;
  const matching=a=>legal.find(m=>m.cards.length===a.length&&a.every(c=>m.cards.includes(c)));
  const suggested=()=>dfChoice(s.hands[s.turn],legal,s.rev,
    s.hands.some((h,i)=>i!==s.turn&&h.length===1));
  const giftCount=()=>gifts[0].length;
  const editable=()=>previous.indexOf(0)<2;
  const partner=()=>previous[3-previous.indexOf(0)];
  function start(){
    s=dfDeal(previous);fast=false;chosen=[];legal=[];
    if(!previous.length){advance();return}
    phase='trade';gifts=dfGifts(s.hands,previous);
    chosen=gifts[0].slice();draw();
  }
  function advance(){
    phase='play';legal=dfLegal(s);chosen=[];
    if(s.opening&&!s.turn)chosen=[dfDiamond3];
    draw();
    if(s.turn)later(()=>play(suggested()),fast?55:legal.length?600:390);
  }
  function play(move){
    const i=s.turn;
    dfPlay(s,move);
    if(i&&move&&!fast)beep(move.cut||move.flip?830:415,.06);
    chosen=[];legal=[];
    if(s.out.length===4){
      phase='score';rounds.push(s.out);
      s.out.forEach((j,k)=>scores[j]+=3-k);draw();
      if(round===3){
        const order=s.out.slice().sort((a,b)=>scores[b]-scores[a]);
        finish(players[order[0]]+'の総合優勝',order.map((j,k)=>
          (k+1)+'位　'+players[j]+'　'+scores[j]+'点').join('<br>')+
          '<br>同点の場合は最終局の順位で決まります。',order[0]===0);
      }
      return;
    }
    if(s.clear){
      phase='clear';draw();
      later(()=>{dfClear(s);advance()},fast?70:820);
    }else advance();
  }
  function toggle(c){
    if(chosen.includes(c))take(chosen,c);
    else if(phase==='trade'){
      if(chosen.length===giftCount())chosen.shift();
      chosen.push(c);
    }else{
      const options=legal.filter(m=>m.cards.includes(c));
      if(!options.length)return;
      const together=options.filter(m=>chosen.every(d=>m.cards.includes(d)));
      if(!together.length)chosen=[];
      chosen.push(c);
      const remaining=together.length?together:options;
      if(s.table&&remaining.length===1)chosen=remaining[0].cards.slice();
    }
    draw();
    $('#field [data-act="c'+c+'"]')?.focus?.({preventScroll:true});
  }
  function history(){
    show('第'+round+'局の履歴','<p>新しい順に表示します。</p>'+s.log.map(({i,move,event})=>
      '<div class="df-entry"><b>'+players[i]+'</b><span>'+(move?move.cards.map(nameCard).join(' ')+' '+event:'パス')+'</span></div>').join(''));
    dialog.scrollTop=0;
  }
  function act(cmd){
    if(cmd==='viewHistory'&&s.log.length){history();return}
    if(cmd==='next'&&phase==='score'&&round<3){previous=s.out;round++;start();return}
    if(cmd==='fast'&&s.out.includes(0)&&phase!=='score'){fast=!fast;draw();return}
    if(phase!=='trade'&&!myTurn())return;
    if(/^c\d+$/.test(cmd)){
      const c=+cmd.slice(1);
      if(s.hands[0].includes(c)&&(phase!=='trade'||editable()))toggle(c);
      return;
    }
    if(phase==='trade'){
      if(cmd==='trade'&&chosen.length===giftCount()){
        gifts[0]=chosen.slice();s.hands=dfExchange(s.hands,previous,gifts);advance();
      }else if(cmd==='default'){chosen=gifts[0].slice();draw()}
      return;
    }
    if(cmd==='pass'&&s.table){play(null);return}
    if(cmd==='hint'&&legal.length){chosen=suggested().cards.slice();draw();return}
    if(cmd==='play'){
      const move=matching(chosen);
      if(move)play(move);
    }
  }
  function scoreBoard(){
    const order=s.out.slice().sort((a,b)=>round===3?scores[b]-scores[a]:0);
    const cells=order.map(i=>'<tr'+(i===0?' class="df-me"':'')+'><th>'+players[i]+'</th>'+
      rounds.map(r=>'<td>'+dfTitles[r.indexOf(i)]+'</td>').join('')+'<td>'+scores[i]+'点</td></tr>').join('');
    return '<div class="df-score"><h2>第'+round+'局　あなたは'+dfTitles[s.out.indexOf(0)]+'！</h2>'+
      '<table><thead><tr><th>名前</th>'+rounds.map((_,i)=>'<th>第'+(i+1)+'局</th>').join('')+
      '<th>合計</th></tr></thead><tbody>'+cells+'</tbody></table>'+
      '<small>大富豪 3点　富豪 2点　貧民 1点　大貧民 0点</small></div>'+
      (round===3?'':ops(mainBtn('next','第'+(round+1)+'局の交換へ')));
  }
  function myHand(){
    const trade=phase==='trade';
    const pending=myTurn()&&chosen.length&&!matching(chosen);
    const completions=pending?legal.filter(m=>chosen.every(c=>m.cards.includes(c))):[];
    return '<div class="hand df-hand">'+s.hands[0].map(c=>{
      const active=trade?editable():myTurn()&&legal.some(m=>m.cards.includes(c));
      const on=chosen.includes(c);
      const next=completions.some(m=>m.cards.includes(c));
      const cls=(on?'chosen':next?'df-next':myTurn()&&!active?'dim':'')+(c===dfJoker?' df-joker':'');
      return card(c,active?'c'+c:'',cls,nameCard(c)+(on?' 選択中':''))
        .replace('<button ','<button aria-pressed="'+on+'" ');
    }).join('')+'</div>';
  }
  function tradeView(){
    const n=giftCount(),other=players[partner()];
    return '<div class="df-board df-swap"><div><b>'+other+'から受け取る札</b>'+miniHand(gifts[partner()])+
      '</div><div><b>'+other+'に渡す札</b>'+miniHand(chosen)+'</div></div>'+
      line('あなたは'+dfTitles[previous.indexOf(0)]+'。'+(editable()?'渡す'+n+'枚を手札から選べます':'強い札から'+n+'枚を渡します'))+
      myHand()+ops(editable()?btn('default','弱い順に選ぶ'):'',mainBtn('trade','交換して開始',chosen.length===n))+
      '<p>前の局の大貧民、'+players[previous[3]]+'から始めます。</p>';
  }
  function instruction(){
    if(phase==='clear')return s.clear+'！　場を流して'+players[s.turn]+'から';
    if(!myTurn())return s.passed.has(0)?'パス中です。場が流れたら参加します':players[s.turn]+'の番です';
    if(!legal.length)return '出せる札がありません。「パス」を押してください';
    const m=matching(chosen);
    if(m){
      const effect=[m.flip?(s.rev?'革命返し':'革命'):null,m.cut].filter(Boolean);
      const label=m.cards.length===1?nameCard(m.cards[0]):dfLabel(m);
      return label+'を選択中'+(effect.length?'　'+effect.join('・')+'！':'　「出す」で決定');
    }
    if(chosen.length){
      return s.opening&&!chosen.includes(dfDiamond3)?'最初は♦3を含めてください':'水色の枠の札を追加して組を完成させます';
    }
    if(s.opening)return 'あなたからです。♦3を含めて出します';
    const t=s.table;
    if(!t)return '手札を選んでください。迷ったら「ヒント」で候補を表示します';
    if(t.low===13)return '♠3でジョーカーを返せます';
    if(t.cards.length===1)return 'あなたの番　場より強い札を1枚選びます';
    return 'あなたの番　場より強い'+t.cards.length+(t.run?'枚の階段':'枚組')+'を選びます';
  }
  function tableView(){
    const t=s.table,last=s.log[0];
    const label=t?players[s.owner]+'　'+dfLabel(t):s.opening?'最初の場':'新しい場';
    const note=last?players[last.i]+(last.move?'が'+dfLabel(last.move)+'を出しました'+last.event:'はパス'):
      (s.opening?'最初は♦3を含めて出します':'交換が終わりました');
    const face=t?'<div class="hand df-pile">'+t.cards.map(c=>card(c)).join('')+'</div>':
      '<div class="df-open">'+dfCrown+'<b>'+players[s.turn]+'から</b><small>1枚 ／ 同じ数字の組 ／ 同じマークの階段</small></div>';
    return '<div class="df-board"><div class="df-owner">'+label+'</div>'+face+
      '<div class="df-last">'+note+'</div></div>';
  }
  function draw(){
    const rev=s.rev;
    const head='<div class="df-head"><b>第 '+round+' / 3 局</b>'+
      '<span class="'+(rev?'df-rev':'')+'">'+(rev?'革命中　2 … 3':'通常　3 … 2')+' → JK</span>'+
      btn('viewHistory','履歴',s.log.length>0)+'</div>';
    if(phase==='score'){render(head+scoreBoard());return}
    const people=seats(s.hands.map((h,i)=>{
      const pos=s.out.indexOf(i);
      const status=pos!==-1?dfTitles[pos]:s.passed.has(i)?'パス '+h.length:h.length+'枚';
      return status+'<small>'+scores[i]+'点</small>';
    }),phase==='trade'?-1:s.turn);
    if(phase==='trade'){render(head+people+tradeView());return}
    const out=s.out.includes(0),me=myTurn(),can=me&&legal.length>0;
    const buttons=out?ops(btn('fast',fast?'通常の速さに戻す':'早送り',true,fast?'picked':'')):
      ops(btn('hint','ヒント',can),mainBtn('play',chosen.length?chosen.length+'枚出す':'出す',me&&!!matching(chosen)),
        btn('pass','パス',me&&!!s.table,me&&!can?'primary':''));
    const status=out?('あなたは'+dfTitles[s.out.indexOf(0)]+'で上がりました'):instruction();
    render(head+people+tableView()+line(status)+(out?'':myHand())+buttons);
  }
  const dfCrown=svg('<path fill="#ffd259" stroke="#182e3d" stroke-width="1.4" stroke-linejoin="round" d="M4 17 1.5 6 8 10 12 3 16 10 22.5 6 20 17ZM4 17H20V21H4Z"/><path fill="#db4843" d="M12 9 14 12 12 15 10 12Z"/>');
  return {start,act,rules:`<p>手札を早くなくした順に大富豪・富豪・貧民・大貧民となり、3・2・1・0点を獲得。3局の合計点を競い、同点なら最終局の上位が勝ちます。</p>
    <p>第1局は♦3を含む手から開始。手札を選び「出す」で決定します。選んだ札をもう一度押すと解除。場に返せる組が1通りに決まると、残りの札も選択されます。「ヒント」で候補を選べます。</p>
    <p>強さは 3 → 4 → … → K → A → 2 → ジョーカーの順。1枚、同じ数字の2〜4枚組、同じマークの連番3枚以上（階段）を出せます。階段は2から3へ続きません。ジョーカーは組の代用に使えますが、階段には使えません。</p>
    <p>場と同じ種類・同じ枚数で、より強い手を出すかパス。パスした人は場が流れるまで休みです。ほかの全員がパスすると最後に出した人から、上がっていたらその次の人から始めます。</p>
    <p>8を含む手で場が流れます（8切り）。ジョーカー1枚は♠3だけで返せ、場が流れます。4枚組か5枚以上の階段で革命。数字の強さが逆転し、もう一度起きると元に戻ります。どの札でも上がれます。</p>
    <p>第2局から大富豪と大貧民は2枚、富豪と貧民は1枚を交換。下位は最強の札から、上位は好きな札を渡します。毎局革命は解除され、前の大貧民から始めます。</p>`};
};
