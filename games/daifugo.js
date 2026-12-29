"use strict";
const dfJoker=52,dfSpade3=2,dfDiamond3=28,dfBase=cardSettings.defaults.daifugo;
const dfRank=c=>c>=52?13:(rank(c)+11)%13;
const dfOrder=(a,b)=>dfRank(a)-dfRank(b)||a-b;
const dfRanks=['3','4','5','6','7','8','9','10','J','Q','K','A','2','JK'];
const dfTitles=['大富豪','富豪','貧民','大貧民'];
const dfPower=(n,rev)=>n===13?13:rev?12-n:n;
const dfReverse=s=>s.rev!==s.back;
const dfName=c=>c===53?'JOKER 2':nameCard(c);
const dfCard=(c,act='',cls='',label='')=>card(c===53?52:c,act,cls,label||dfName(c));
const dfSuits=bits=>suits.filter((_,i)=>bits&(1<<i)).join('');
const dfHand=(a,hidden=false)=>'<div class="hand mini">'+a.map(c=>hidden?card(-1):dfCard(c)).join('')+'</div>';
const dfBits=a=>a.reduce((bits,c)=>c>=52?bits:bits|(1<<suit(c)),0);
function dfMoves(cards,table,rev,opening=false,r=dfBase,lock=0,step=false){
  const moves=[],groups=range(13).map(()=>[]),runs=range(4).map(()=>[]);
  const jokers=cards.filter(c=>c>=52);
  for(const c of cards){
    if(c>=52)continue;
    groups[dfRank(c)].push(c);runs[suit(c)][dfRank(c)]=c;
  }
  function add(a,low,run=false){
    if(opening&&!a.includes(dfDiamond3))return;
    const n=a.length,wild=a.filter(c=>c>=52).length,bits=dfBits(a);
    const counter=r.counter&&table?.low===13&&table.cards.length===1&&n===1&&a[0]===dfSpade3;
    const sand=r.sand&&!run&&n===3&&low===0&&!wild;
    if(table&&!counter&&!sand){
      if(table.run!==run||n!==table.cards.length)return;
      const delta=dfPower(low,rev)-dfPower(table.low,rev);
      if(delta<=0||step&&low!==13&&delta!==1)return;
      if(dfSuits(lock&~bits).length>(run?0:wild))return;
    }
    const real=x=>a.filter(c=>dfRank(c)===x).length;
    const effect=x=>run&&!r.runFX?0:real(x);
    const cut=counter?'♠3返し':sand?'砂嵐':
      r.cut&&(!run||r.cut===2)&&real(5)?'8切り':
      r.ambulance&&n===2&&real(6)===2?'救急車':r.six&&n===2&&real(3)===2?'ろくろ首':
      low===13&&n===2?'ジョーカー2枚':'';
    const coup=r.coup&&n===3&&real(6)===3;
    const flip=run?!!r.runRev&&n>=r.runRev:r.rev&&n>=4||coup;
    const back=!!(r.back&&effect(8)),reverse=!!(r.nine&&effect(6)||r.bomb===2&&effect(9));
    const skip=r.skip&&effect(2)?(r.skip===1?1:effect(2)):0;
    const qty=(mode,v)=>mode?Math.min(mode===1?1:4,effect(v)):0;
    const give=qty(r.give,4),drop=qty(r.drop,7),bomb=!!(r.bomb===1&&effect(9));
    const foul=r.banJoker&&wild?'ジョーカー':r.banHigh&&real(rev?0:12)?'最強札':
      r.banCut&&cut==='8切り'?'8切り':r.banSpade&&n===1&&a[0]===dfSpade3?'♠3':'';
    moves.push({cards:a,low,run,bits,wild,cut,flip,coup,back,reverse,skip,give,drop,bomb,foul});
  }
  if(!table?.run||r.sand){
    for(const c of jokers)add([c],13);
    if(jokers.length===2)add(jokers,13);
    for(const [n,group] of groups.entries()){
      for(let mask=1;mask<(1<<group.length);mask++){
        const a=group.filter((_,i)=>mask&(1<<i));
        add(a,n);
        for(const c of jokers)if(r.big||a.length<4)add([...a,c],n);
        if(jokers.length===2&&(r.big||a.length<3))add([...a,...jokers],n);
      }
    }
  }
  if(r.runs&&(!table||table.run)){
    for(const row of runs){
      const used=new Set(),wild=r.runJoker?jokers:[];
      for(let n=table?.cards.length??r.runs;n<=Math.min(13,cards.length);n++){
        // Consider the strongest legal interpretation of each set of physical cards first.
        for(let k=0;k<=13-n;k++){
          const start=rev?k:13-n-k,sequence=range(n).map(j=>row[start+j]);
          // A player may keep a matching natural card and substitute a joker.
          if(sequence.filter(c=>c===undefined).length>wild.length)continue;
          const hand=[];
          function build(j,free){
            if(j===n){
              const key=hand.slice().sort((a,b)=>a-b).join(',');
              if(!used.has(key)){used.add(key);add(hand.slice(),start,true)}
              return;
            }
            if(sequence[j]!==undefined){hand.push(sequence[j]);build(j+1,free);hand.pop()}
            for(const c of free){
              hand.push(c);build(j+1,free.filter(v=>v!==c));hand.pop();
            }
          }
          build(0,wild);
        }
        if(table)break;
      }
    }
  }
  return moves;
}
function dfChoice(hand,moves,rev,urgent,r=dfBase){
  function value(m){
    const a=m.cards,left=hand.filter(c=>!a.includes(c));
    if(!left.length)return m.foul?-10000:10000;
    const strength=dfPower(m.low,rev);
    const broken=left.filter(c=>a.some(d=>dfRank(c)===dfRank(d))).length;
    const reversal=m.flip?sum(left.map(c=>dfPower(dfRank(c),!rev)-dfPower(dfRank(c),rev)))/left.length:0;
    const finisher=m.cut&&dfMoves(left,null,rev!==m.flip,false,r).some(x=>x.cards.length===left.length&&!x.foul);
    return (finisher?500:0)+a.length*15+(m.cut?6:0)+reversal*2-broken*5+
      (urgent?strength*2:-strength)-(m.wild&&!urgent?20:0)-(a.includes(dfSpade3)?2:0)+
      9*(m.drop+m.give)+(m.foul&&left.length===1?10:0);
  }
  let top=-Infinity,best;
  for(const move of moves){const score=value(move);if(score>top){best=move;top=score}}
  return best;
}
function dfFirst(s){
  if(s.previous.length){
    s.turn=[s.previous[3],s.previous[0],s.hands.findIndex(h=>h.includes(dfDiamond3))][s.r.leader]??rand(4);
  }else s.turn=s.r.opening===2?0:s.r.opening===3?rand(4):s.hands.findIndex(h=>h.includes(dfDiamond3));
}
function dfDeal(previous=[],stock=null,r=dfBase){
  stock??=shuffle(range(52+r.jokers));
  const hands=range(4).map(()=>[]),extra=rand(4);
  stock.forEach((c,i)=>hands[(i+extra)%4].push(c));
  hands.forEach(h=>h.sort(dfOrder));
  const s={r,hands,previous,opening:!previous.length&&!r.opening,table:null,owner:-1,rev:false,back:false,
    passed:new Set(),out:[],penalties:[],fallen:[],log:[],clear:'',lock:0,step:false,dir:1,queue:[],discard:[]};
  dfFirst(s);return s;
}
function dfGifts(hands,previous,r=dfBase){
  return hands.map((h,i)=>{
    const pos=previous.indexOf(i),n=pos===0||pos===3?r.trade:Math.max(1,r.trade-1);
    return !r.trade?[]:pos<2?h.slice(0,n):h.slice(-n);
  });
}
function dfExchange(hands,previous,gifts){
  return hands.map((h,i)=>{
    const partner=previous[3-previous.indexOf(i)];
    return h.filter(c=>!gifts[i].includes(c)).concat(gifts[partner]).sort(dfOrder);
  });
}
function dfLabel(m){
  if(m.run)return dfRanks[m.low]+'〜'+dfRanks[m.low+m.cards.length-1]+'の階段';
  return (m.low===13?'ジョーカー':dfRanks[m.low])+(m.cards.length>1?'の'+m.cards.length+'枚組':'');
}
function dfLegal(s){
  if(s.response){
    return dfMoves(s.hands[s.turn].filter(c=>dfRank(c)===1),null,false,false,s.r)
      .filter(m=>m.cards.length===2).map(m=>({...m,cut:'4止め'}));
  }
  return dfMoves(s.hands[s.turn],s.table,dfReverse(s),s.opening,s.r,s.lock,s.step);
}
const dfInactive=(s,j)=>s.out.includes(j)||s.penalties.includes(j)||s.fallen.includes(j);
function dfNext(s,i,eligible=()=>true){
  for(let k=1;k<=4;k++){
    const j=(i+k*s.dir+4)%4;
    if(!dfInactive(s,j)&&s.hands[j].length&&eligible(j))return j;
  }
  return -1;
}
function dfLocks(s,m){
  const t=s.table;
  if(!t)return;
  if(s.r.lock&&!m.wild&&!t.wild){
    if(s.r.lock===2||m.bits===t.bits)s.lock|=m.bits&t.bits;
  }
  if(s.r.step&&m.low!==13&&dfPower(m.low,dfReverse(s))-dfPower(t.low,dfReverse(s))===1)s.step=true;
}
function dfPlay(s,m){
  const i=s.turn;
  if(s.queue.length||s.clear||i<0||(!m&&!s.table))return;
  const log={i,move:m,event:''};
  s.log.unshift(log);
  if(!m){
    s.passed.add(i);
    if(s.response)dfCheckFour(s);else dfAdvance(s);
    return;
  }
  s.response=false;
  for(const c of m.cards)take(s.hands[i],c);
  if(s.r.rejoin)s.passed.clear();
  dfLocks(s,m);
  s.owner=i;s.table=m;s.opening=false;
  if(m.flip){s.rev=!s.rev;log.event+=m.coup?' クーデター！':s.rev?' 革命！':' 革命返し！'}
  if(m.back){s.back=!s.back;log.event+=s.back?' 11バック':' バック解除'}
  if(m.reverse){s.dir*=-1;log.event+=s.dir<0?' 逆回りに変更':' 順回りに変更'}
  if(m.cut)log.event+=' '+m.cut;
  if(!s.hands[i].length)log.foul=m.foul;
  if(m.give)s.queue.push({kind:'give',n:m.give,required:s.r.give===3,to:dfNext(s,i)});
  if(m.drop)s.queue.push({kind:'drop',n:m.drop,required:s.r.drop===3});
  if(m.bomb)s.queue.push({kind:'bomb'});
  dfPending(s);
}
function dfPending(s){
  while(s.queue.length){
    const q=s.queue[0];
    if(q.kind==='bomb')return;
    q.n=Math.min(q.n,s.hands[s.turn].length);
    if(q.n)return;
    s.queue.shift();
  }
  dfAdvance(s);
}
function dfResolve(s,pick){
  const i=s.turn,q=s.queue[0],log=s.log[0];
  if(!q)return false;
  if(q.kind==='bomb'){
    if(!Number.isInteger(pick)||pick<0||pick>12)return false;
    const removed=[];
    for(const [j,h] of s.hands.entries())if(!dfInactive(s,j))for(const c of h.slice())if(dfRank(c)===pick){take(h,c);removed.push(c)}
    s.discard.push(...removed);log.event+=' Qボンバー '+dfRanks[pick]+'（'+removed.length+'枚）';
  }else{
    const h=s.hands[i];
    if(!Array.isArray(pick)||pick.length>q.n||q.required&&pick.length!==q.n||
        new Set(pick).size!==pick.length||!pick.every(c=>h.includes(c)))return false;
    for(const c of pick)take(h,c);
    if(q.kind==='give'){
      s.hands[q.to].push(...pick);s.hands[q.to].sort(dfOrder);
      log.event+=' '+players[q.to]+'に'+pick.length+'枚渡し';
      if(i===0||q.to===0)log.event+=' '+pick.map(dfName).join(' ');
    }else{
      s.discard.push(...pick);log.event+=' '+pick.length+'枚捨て';
    }
    if(!h.length&&s.r.banEffect)log.foul=q.kind==='give'?'7渡し':'10捨て';
  }
  s.queue.shift();dfPending(s);return true;
}
function dfAutoEffect(s){
  const q=s.queue[0],hand=s.hands[s.turn],rev=dfReverse(s);
  const order=hand.slice().sort((a,b)=>dfPower(dfRank(a),rev)-dfPower(dfRank(b),rev));
  if(q.kind==='bomb')return dfRank(order.find(c=>c<52)??2);
  const n=!q.required&&s.r.banEffect?Math.min(hand.length-1,q.n):q.n;
  return order.slice(0,n);
}
function dfCheckFour(s){
  const j=dfNext(s,s.turn,k=>k!==s.owner&&!s.passed.has(k)&&s.hands[k].filter(c=>dfRank(c)===1).length>=2);
  s.response=j!==-1;
  if(s.response)s.turn=j;
  else {s.clear='8切り';s.turn=dfInactive(s,s.owner)?dfNext(s,s.owner):s.owner}
}
function dfAdvance(s){
  const i=s.turn,log=s.log[0],m=log.move;
  // Resolve simultaneous empty hands in play order. An illegal finish cannot trigger a fall.
  for(let k=0;k<4;k++){
    const j=(i+k*s.dir+4)%4;
    if(dfInactive(s,j)||s.hands[j].length)continue;
    if(j===i&&log.foul){
      s.penalties.push(j);log.event+=' '+log.foul+'で反則上がり';continue;
    }
    s.out.push(j);log.event+=' '+players[j]+' '+s.out.length+'位';
    const rich=s.previous[0];
    if(s.r.fall&&s.out.length===1&&rich!=null&&!dfInactive(s,rich)){
      s.fallen.push(rich);log.event+=' '+players[rich]+'が都落ち';
    }
  }
  const active=range(4).filter(j=>!dfInactive(s,j));
  if(active.length<=1){
    s.out.push(...active,...s.fallen,...s.penalties.slice().reverse());
    s.turn=-1;return;
  }
  if(m?.cut==='8切り'&&m.cards.length===1&&s.r.four){dfCheckFour(s);return}
  const candidates=range(3).map(k=>(i+(k+1)*s.dir+4)%4).filter(j=>j!==s.owner&&!dfInactive(s,j)&&!s.passed.has(j));
  const skip=m?.skip||0;
  if(skip)log.event+=' '+Math.min(skip,candidates.length)+'人飛ばし';
  if(candidates[skip]===undefined||m?.cut){
    s.clear=m?.cut||(skip?'5飛び':'全員パス');
    s.turn=dfInactive(s,s.owner)?dfNext(s,s.owner):s.owner;
  }else s.turn=candidates[skip];
}
function dfClear(s){
  s.table=null;s.owner=-1;s.passed.clear();s.clear='';s.lock=0;s.step=false;s.back=false;
}
games.daifugo=()=>{
  const r=cardSettings.get('daifugo');
  let s,phase,chosen,legal,gifts,previous=[],round=1,fast=false,declareRun=false;
  const scores=[0,0,0,0],rounds=[];
  const myTurn=()=>phase==='play'&&s.turn===0;
  const matches=a=>legal.filter(m=>m.cards.length===a.length&&a.every(c=>m.cards.includes(c)));
  const matching=a=>matches(a).find(m=>m.run===declareRun)??matches(a)[0];
  const suggested=()=>dfChoice(s.hands[s.turn],legal,dfReverse(s),
    s.hands.some((h,i)=>i!==s.turn&&!dfInactive(s,i)&&h.length===1),r);
  const giftCount=()=>gifts[0].length;
  const editable=()=>previous.indexOf(0)<2;
  const partner=()=>previous[3-previous.indexOf(0)];
  function start(){
    s=dfDeal(previous,null,r);fast=false;chosen=[];legal=[];
    if(!previous.length||!r.trade){advance();return}
    phase='trade';gifts=dfGifts(s.hands,previous,r);
    chosen=gifts[0].slice();draw();
  }
  function advance(){
    phase='play';legal=dfLegal(s);chosen=[];declareRun=false;
    if(s.opening&&!s.turn)chosen=[dfDiamond3];
    draw();
    if(s.turn)later(()=>{
      const m=suggested();
      play(m&&m.foul&&s.table&&m.cards.length===s.hands[s.turn].length?null:m);
    },fast?55:legal.length?600:390);
  }
  function play(move){
    const i=s.turn;
    dfPlay(s,move);
    if(i&&move&&!fast)beep(move.cut||move.flip?830:415,.06);
    proceed();
  }
  function resolve(choice){
    if(dfResolve(s,choice))proceed();
  }
  function proceed(){
    chosen=[];legal=[];
    if(s.queue.length){
      phase='effect';draw();
      if(s.turn)later(()=>resolve(dfAutoEffect(s)),fast?40:580);
      return;
    }
    if(s.out.length===4){
      phase='score';rounds.push(s.out);
      s.out.forEach((j,k)=>scores[j]+=3-k);draw();
      if(round===r.rounds){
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
      '<div class="df-entry"><b>'+players[i]+'</b><span>'+(move?move.cards.map(dfName).join(' ')+' '+event:'パス')+'</span></div>').join(''));
    dialog.scrollTop=0;
  }
  function act(cmd){
    if(cmd==='viewHistory'&&s.log.length){history();return}
    if(cmd==='next'&&phase==='score'&&round<r.rounds){previous=s.out;round++;start();return}
    if(cmd==='fast'&&dfInactive(s,0)&&phase!=='score'){fast=!fast;draw();return}
    if(phase==='effect'&&!s.turn){
      const q=s.queue[0];
      if(q.kind==='give'&&r.sendTo&&/^to[1-3]$/.test(cmd)){
        const j=+cmd.slice(2);
        if(!dfInactive(s,j)&&s.hands[j].length){q.to=j;draw()}
      }else if(q.kind==='bomb'){
        if(/^bomb[0-9]+$/.test(cmd))resolve(+cmd.slice(4));
      }else if(cmd==='resolve')resolve(chosen);
      else if(cmd==='none'&&!q.required)resolve([]);
      else if(/^c[0-9]+$/.test(cmd)){
        const c=+cmd.slice(1);
        if(!s.hands[0].includes(c))return;
        if(chosen.includes(c))take(chosen,c);
        else {if(chosen.length>=q.n)chosen.shift();chosen.push(c)}
        draw();
      }
      return;
    }
    if(phase!=='trade'&&!myTurn())return;
    if(/^c\d+$/.test(cmd)){
      const c=+cmd.slice(1);
      if(s.hands[0].includes(c)&&(phase!=='trade'||editable()))toggle(c);
      return;
    }
    if(phase==='trade'){
      if(cmd==='trade'&&chosen.length===giftCount()){
        gifts[0]=chosen.slice();s.hands=dfExchange(s.hands,previous,gifts);
        if(r.leader===2)dfFirst(s);
        advance();
      }else if(cmd==='default'){chosen=gifts[0].slice();draw()}
      return;
    }
    if(cmd==='pass'&&s.table){play(null);return}
    if(cmd==='declare'){declareRun=!declareRun;draw();return}
    if(cmd==='hint'&&legal.length){const m=suggested();chosen=m.cards.slice();declareRun=m.run;draw();return}
    if(cmd==='play'){
      const move=matching(chosen);
      if(move)play(move);
    }
  }
  function scoreBoard(){
    const order=s.out.slice().sort((a,b)=>round===r.rounds?scores[b]-scores[a]:0);
    const visible=Math.max(0,rounds.length-3);
    const cells=order.map(i=>'<tr'+(i===0?' class="df-me"':'')+'><th>'+players[i]+'</th>'+
      rounds.slice(visible).map(r=>'<td>'+dfTitles[r.indexOf(i)]+'</td>').join('')+'<td>'+scores[i]+'点</td></tr>').join('');
    return '<div class="df-score"><h2>第'+round+'局　あなたは'+dfTitles[s.out.indexOf(0)]+'！</h2>'+
      '<table><thead><tr><th>名前</th>'+rounds.slice(visible).map((_,i)=>'<th>第'+(i+1+visible)+'局</th>').join('')+
      '<th>合計</th></tr></thead><tbody>'+cells+'</tbody></table>'+
      (visible?'<small>直近3局の順位と全'+round+'局の合計点</small>':'')+
      '<small>大富豪 3点　富豪 2点　貧民 1点　大貧民 0点</small></div>'+
      (s.penalties.length?'<p>反則上がり　'+s.penalties.map(j=>players[j]).join('・')+'</p>':'')+
      (s.fallen.length?'<p>都落ち　'+players[s.fallen[0]]+'</p>':'')+
      (round===r.rounds?'':ops(mainBtn('next','第'+(round+1)+(r.trade?'局の交換へ':'局へ'))));
  }
  function myHand(){
    const trade=phase==='trade';
    const pending=myTurn()&&chosen.length&&!matching(chosen);
    const completions=pending?legal.filter(m=>chosen.every(c=>m.cards.includes(c))):[];
    return '<div class="hand df-hand">'+s.hands[0].map(c=>{
      const active=phase==='effect'?!s.turn&&s.queue[0].kind!=='bomb':trade?editable():myTurn()&&legal.some(m=>m.cards.includes(c));
      const on=chosen.includes(c);
      const next=completions.some(m=>m.cards.includes(c));
      const cls=(on?'chosen':next?'df-next':myTurn()&&!active?'dim':'')+(c>=dfJoker?' df-joker':'');
      return dfCard(c,active?'c'+c:'',cls,dfName(c)+(on?' 選択中':''))
        .replace('<button ','<button aria-pressed="'+on+'" ');
    }).join('')+'</div>';
  }
  function tradeView(){
    const n=giftCount(),other=players[partner()];
    return '<div class="df-board df-swap"><div><b>'+other+'から受け取る札</b>'+dfHand(gifts[partner()],r.blind)+
      '</div><div><b>'+other+'に渡す札</b>'+dfHand(chosen)+'</div></div>'+
      line('あなたは'+dfTitles[previous.indexOf(0)]+'。'+(editable()?'渡す'+n+'枚を手札から選べます':'強い札から'+n+'枚を渡します'))+
      myHand()+ops(editable()?btn('default','弱い順に選ぶ'):'',mainBtn('trade','交換して開始',chosen.length===n))+
      '<p>交換後は'+['前の大貧民','前の大富豪','♦3を持つ人','ランダムに決めた人'][r.leader]+'から始めます。</p>';
  }
  function effectView(){
    const q=s.queue[0];
    if(q.kind==='bomb'){
      return line('Qボンバー　指定した数字を全員が捨てます')+myHand()+
        '<div class="df-bomb">'+dfRanks.slice(0,13).map((v,i)=>btn('bomb'+i,v)).join('')+'</div>';
    }
    const give=q.kind==='give',verb=give?players[q.to]+'に渡す':'捨てる';
    const to=give&&r.sendTo?'<div class="df-declare">'+range(4).filter(j=>j&&!dfInactive(s,j)&&s.hands[j].length)
      .map(j=>btn('to'+j,players[j]+' '+s.hands[j].length+'枚',true,q.to===j?'picked':'')).join('')+'</div>':'';
    const warning=r.banEffect&&s.hands[0].length===chosen.length;
    return line((give?'7渡し　':'10捨て　')+verb+'札を'+q.n+'枚'+(q.required?'':'まで')+'選んでください')+
      to+myHand()+ops(q.required?'':btn('none','見送る'),mainBtn('resolve',warning?'反則で上がる':chosen.length+'枚'+verb,
      !!chosen.length&&(!q.required||chosen.length===q.n)));
  }
  function instruction(){
    if(phase==='clear')return s.clear+'！　場を流して'+players[s.turn]+'から';
    if(!myTurn())return s.passed.has(0)?(r.rejoin?'パス中です。場の札が変わると復帰します':'パス中です。場が流れたら参加します'):players[s.turn]+'の番です';
    if(!legal.length)return '出せる札がありません。「パス」を押してください';
    const m=matching(chosen);
    if(m){
      if(m.foul&&m.cards.length===s.hands[0].length)return 'この手で上がると反則です（'+m.foul+'）';
      const effect=[m.flip?(m.coup?'クーデター':s.rev?'革命返し':'革命'):null,m.cut,m.back&&'11バック',m.reverse&&'リバース',
        m.give&&'7渡し',m.drop&&'10捨て',m.skip&&'5飛び',m.bomb&&'Qボンバー'].filter(Boolean);
      const label=m.cards.length===1?dfName(m.cards[0]):dfLabel(m);
      return label+'を選択中'+(effect.length?'　'+effect.join('・')+'！':'　「出す」で決定');
    }
    if(chosen.length){
      return s.opening&&!chosen.includes(dfDiamond3)?'最初は♦3を含めてください':'水色の枠の札を追加して組を完成させます';
    }
    if(s.opening)return 'あなたからです。♦3を含めて出します';
    const t=s.table;
    if(!t)return '手札を選んでください。迷ったら「ヒント」で候補を表示します';
    if(s.response)return '4を2枚出して8切りを止めるか、パスしてください';
    if(legal.every(m=>m.cut==='砂嵐'))return '3を3枚出して砂嵐で流せます';
    if(t.low===13)return '♠3でジョーカーを返せます';
    if(t.cards.length===1)return 'あなたの番　場より強い札を1枚選びます';
    return 'あなたの番　場より強い'+t.cards.length+(t.run?'枚の階段':'枚組')+'を選びます';
  }
  function tableView(){
    const t=s.table,last=s.log[0];
    const label=t?players[s.owner]+'　'+dfLabel(t):s.opening?'最初の場':'新しい場';
    const note=last?players[last.i]+(last.move?'が'+dfLabel(last.move)+'を出しました'+last.event:'はパス'):
      (s.opening?'最初は♦3を含めて出します':round>1&&r.trade?'交換が終わりました':'最初の札を出します');
    const face=t?'<div class="hand df-pile">'+t.cards.map(c=>dfCard(c)).join('')+'</div>':
      '<div class="df-open">'+dfCrown+'<b>'+players[s.turn]+'から</b><small>1枚 ／ 同じ数字の組'+(r.runs?' ／ 同じマークの階段':'')+'</small></div>';
    return '<div class="df-board"><div class="df-owner">'+label+'</div>'+face+
      '<div class="df-last">'+note+'</div></div>';
  }
  function draw(){
    const rev=dfReverse(s);
    const flags=[s.lock&&dfSuits(s.lock)+'縛り',s.step&&'数字縛り',s.dir<0&&'逆回り',s.back&&'11バック',s.back&&s.rev&&'革命中'].filter(Boolean);
    const effects=flags.length?'<div class="df-active">'+flags.join('　')+'</div>':'';
    const head='<div class="df-head"><b>第 '+round+' / '+r.rounds+' 局</b>'+
      '<span class="'+(rev?'df-rev':'')+'">'+(rev?(s.rev?'革命中':'逆転中')+'　2 … 3':'通常　3 … 2')+(r.jokers?' → JK':'')+'</span>'+
      btn('viewHistory','履歴',s.log.length>0)+'</div>';
    if(phase==='score'){render(head+scoreBoard());return}
    const people=seats(s.hands.map((h,i)=>{
      const pos=s.out.indexOf(i);
      const status=s.fallen.includes(i)?'都落ち':s.penalties.includes(i)?'反則':pos!==-1?dfTitles[pos]:s.passed.has(i)?'パス '+h.length:h.length+'枚';
      return status+'<small>'+scores[i]+'点</small>';
    }),phase==='trade'?-1:s.turn);
    if(phase==='trade'){render(head+people+tradeView());return}
    const board=head+people+effects+tableView();
    if(phase==='effect'&&!s.turn){render(board+effectView());return}
    const out=dfInactive(s,0),me=myTurn(),can=me&&legal.length>0;
    const m=matching(chosen),illegal=m?.foul&&m.cards.length===s.hands[0].length;
    const declare=matches(chosen).length>1?ops(btn('declare',declareRun?'同じ数字の組に変更':'階段に変更')):'';
    const buttons=out?ops(btn('fast',fast?'通常の速さに戻す':'早送り',true,fast?'picked':'')):
      ops(btn('hint','ヒント',can),mainBtn('play',illegal?'反則で上がる':chosen.length?chosen.length+'枚出す':'出す',me&&!!matching(chosen)),
        btn('pass','パス',me&&!!s.table,me&&!can?'primary':''));
    const status=out?(s.penalties.includes(0)?'反則上がりで退場しました':s.fallen.includes(0)?'都落ちで退場しました':
      'あなたは'+dfTitles[s.out.indexOf(0)]+'で上がりました'):phase==='effect'?players[s.turn]+'が特殊札の効果を選んでいます':instruction();
    render(board+line(status)+(out?'':myHand())+declare+buttons);
  }
  const dfCrown=svg('<path fill="#ffd259" stroke="#182e3d" stroke-width="1.4" stroke-linejoin="round" d="M4 17 1.5 6 8 10 12 3 16 10 22.5 6 20 17ZM4 17H20V21H4Z"/><path fill="#db4843" d="M12 9 14 12 12 15 10 12Z"/>');
  return {start,act,settings:r,get rules(){
    return '<p>4人で'+r.rounds+'局。手札をなくした順に大富豪・富豪・貧民・大貧民となり、3・2・1・0点を獲得。同点なら最終局の上位が勝ちます。</p>'+
      '<p>札を選び「出す」で決定。もう一度押すと解除。「ヒント」で候補を選べます。場に返す手が1通りに決まると残りの札も選択します。</p>'+
      '<p>強さは3から4、5、…、K、A、2の順です。'+(r.jokers?'ジョーカーは最強で、組の代用にもなります。':'')+
      '1枚、同じ数字の組'+(r.runs?'、同じマークの連番'+r.runs+'枚以上（階段）':'')+'を出せます。場と同じ種類・枚数で上回るか、パスしてください。</p>'+
      '<p>ほかの全員がパスすると最後に出した人から、退場していたらその次の人から始めます。'+
      '反則者は先に反則した人から4位、3位、2位の順です。都落ちは反則者より上位です。</p>'+
      cardSettings.details('daifugo',r);
  }};
};
