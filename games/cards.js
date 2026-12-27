"use strict";
const suits=['♠','♥','♦','♣'], ranks='A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ');
const rank=c=>c%13, suit=c=>Math.floor(c/13);
const nameCard=c=>c===52?'JOKER':suits[suit(c)]+ranks[rank(c)];
function deck(){return shuffle(range(52))}
function deal(count,n,stock=deck()){
  return range(count).map(()=>stock.splice(0,n).sort((a,b)=>a-b));
}
function card(c,act='',cls='',label=''){
  const back=c<0, joker=c===52, ink=[1,2].includes(suit(c))?'red':'';
  const tag=act?'button':'span';
  return `<${tag} class="pc ${ink} ${back?'backcard':''} ${cls}" ${act?`data-act="${act}"`:''} aria-label="${label||(back?'裏向きの札':nameCard(c))}">${back?'':joker?
    '<b>★</b><em>JK</em><i>★</i>':`<b>${ranks[rank(c)]}</b><em>${suits[suit(c)]}</em><i>${ranks[rank(c)]}</i>`}</${tag}>`;
}
function hand(a,can=()=>true,sel=[],cmd='c'){
  return `<div class="hand">${a.map(c=>card(c,can(c)?cmd+c:'',sel.includes(c)?'chosen':can(c)?'':'dim')).join('')}</div>`;
}
function miniHand(a){
  return `<div class="hand mini">${a.map(c=>card(c)).join('')}</div>`;
}
function topCards(cs,act=''){
  return `<div class="hand">${cs.map(c=>card(c,act)).join('')}</div>`;
}
games.sevens=()=>{
  const h=deal(4,13), limits=range(4).map(()=>[6,6]), passes=[3,3,3,3];
  let turn=h.findIndex(a=>a.includes(32)),last=-1,msg='♦7 を持つ人からスタート';
  for(const a of h)for(const c of [...a])if(rank(c)===6)take(a,c);
  function legal(c){
    const [l,r]=limits[suit(c)];return rank(c)===l-1||rank(c)===r+1;
  }
  function draw(){
    let board=range(52).map(c=>{
      const [l,r]=limits[suit(c)],seen=rank(c)>=l&&rank(c)<=r;
      return seen?card(c,'',last===c?'new':''):`<span class="empty ${!turn&&h[0].includes(c)&&legal(c)?'goal':''}">${ranks[rank(c)]}</span>`;
    }).join('');
    const can=h[0].some(legal);
    render(seats(h.map((a,i)=>`${a.length}枚 ・ 残${passes[i]}回`),turn)+
      `<div class="sevensBoard">${board}</div>`+line(msg)+
      ops(btn('pass',`パス（残り${passes[0]}回）`,!turn&&passes[0]>0),`<span>${turn?players[turn]+'の番':can?'明るい札を出します':'出せる札がありません'}</span>`)+hand(h[0],c=>!turn&&legal(c)));
  }
  function advance(){
    draw();
    const i=turn,valid=h[i].filter(legal);
    if(!valid.length&&!passes[i]){
      finish(players[i]+' が脱落',i?'相手のパスが尽きました。あなたの勝ちです。':'パスを使い切り、出せる札がなくなりました。',i!==0);return;
    }
    if(i)later(()=>{
      // Prefer a lane with more of our own cards still waiting behind this play.
      function value(c){return h[i].filter(v=>suit(v)===suit(c)&&(rank(v)-6)*(rank(c)-6)>0).length}
      play(valid.sort((a,b)=>value(b)-value(a))[0]);
    },430);
  }
  function play(c){
    if(c===undefined){
      if(!passes[turn])return;
      passes[turn]--;msg=players[turn]+' はパス';
    }else{
      if(!h[turn].includes(c)||!legal(c))return;
      take(h[turn],c);limits[suit(c)][rank(c)<6?0:1]=rank(c);
      last=c;msg=players[turn]+' が '+nameCard(c)+' を出しました';
    }
    if(!h[turn].length){draw();finish(players[turn]+' の勝ち','最後の1枚は '+nameCard(c)+' でした。',turn===0);return}
    turn=(turn+1)%4;advance();
  }
  return {start:advance,act(s){if(!turn)play(s==='pass'?undefined:+s.slice(1))},
    rules:'<p>手札を先になくせば勝ち。♦7 を持っていた人から時計回りに進みます。</p><p>同じマークの7から、数字を左右へつなげます。場につながる手札を1枚選びます。AとKはつながりません。</p><p>パスは各自3回まで。4回目が必要になるとその人が負け、残り全員が勝ちです。</p>'};
};

games.blackjack=()=>{
  let shoe=[],chips=100,bet=10,phase='bet',msg='賭けるチップを選びます',bank=[],hands=[],i=0,round=1;
  const points=c=>Math.min(10,rank(c)+1);
  function total(a){
    let n=sum(a.map(points));return n<=11&&a.some(c=>!rank(c))?n+10:n;
  }
  const natural=a=>a.length===2&&total(a)===21;
  function draw(){
    const show=phase!=='play',p=hands[i];
    const controls=phase==='play'?ops(mainBtn('hit','ヒット'),btn('stand','スタンド'),
      btn('double','ダブル',p.a.length===2&&chips>=p.bet),
      btn('split','スプリット',hands.length===1&&chips>=bet&&points(p.a[0])===points(p.a[1])&&p.a.length===2)):
      phase==='dealer'?'':ops(...[10,20,50].map(x=>btn('b'+x,x,chips>=x,'chip '+(bet===x?'picked':''))),mainBtn('deal',`${bet} 枚で配る`,chips>=bet));
    render(seats(['第 '+round+' 局',chips+' 枚',hands.length?sum(hands.map(x=>x.bet))+' 枚':'—'],-1,['ラウンド','手持ち','この局'])+
      `<div class="bj ${bank.length?'':'waiting'}"><div class="bank">ディーラー　${!bank.length?'':show?total(bank):points(bank[0])+' ＋ ？'}
      ${topCards(!bank.length?[-1,-1]:show?bank:[bank[0],-1])}</div><div class="bets">${hands.length?hands.map((p,j)=>`<div class="${j===i&&!show?'playing':''}">あなた　${total(p.a)}　${p.note||'×'+p.bet}${topCards(p.a)}</div>`).join(''):'<strong>BLACKJACK<br><small>A は 1 または 11　絵札は 10</small></strong>'}</div></div>`+line(msg)+controls);
  }
  function settle(){
    const d=total(bank),before=chips+sum(hands.map(x=>x.bet));
    for(const p of hands){
      const t=total(p.a),bj=hands.length===1&&natural(p.a);
      let payout;
      if(t>21||(!bj&&natural(bank))){payout=0}
      else if(bj&&!natural(bank)){payout=p.bet*2.5}
      else if(d>21||t>d)payout=p.bet*2;
      else payout=t===d?p.bet:0;
      chips+=payout;
      p.note=payout===0?'負け':payout===p.bet?'引き分け':bj?'BJ！':'勝ち';
    }
    msg=`${hands.map(p=>p.note).join('・')}　${chips>before?'+':''}${chips-before} 枚`;
    phase='bet';if(bet>chips)bet=10;
    draw();
    if(chips<10||round>=10)finish(chips<10?'チップ切れ':'10局終了',`手持ちは ${chips} 枚です。`,chips>100,chips);
  }
  function dealer(){
    if(hands.some(x=>total(x.a)<=21)&&total(bank)<17){bank.push(shoe.pop());draw();later(dealer,430)}
    else settle();
  }
  function next(){
    i++;while(i<hands.length&&total(hands[i].a)>=21)i++;
    if(i===hands.length){phase='dealer';msg='ディーラーの番';draw();later(dealer,450)}
    else {msg='21を超えないように、もう1枚引くか決めます';draw()}
  }
  function act(s){
    if(phase==='bet'){
      if(s!=='deal'){bet=+s.slice(1);draw();return}
      if(hands.length)round++;
      chips-=bet;shoe=deck();hands=[{a:shoe.splice(0,2),bet}];bank=shoe.splice(0,2);i=-1;
      phase='play';
      if(natural(bank)||natural(hands[0].a)){i=0;settle()}else next();
      return;
    }
    if(phase!=='play')return;
    const p=hands[i];
    if(s==='split'){
      chips-=bet;hands.push({a:[p.a.pop(),shoe.pop()],bet});p.a.push(shoe.pop());
      if(rank(p.a[0])===0)i=1;
      if(i===1||total(p.a)===21)next();else draw();return;
    }
    if(s==='double'){chips-=p.bet;p.bet*=2}
    if(s!=='stand')p.a.push(shoe.pop());
    if(s!=='hit'||total(p.a)>=21)next();else draw();
  }
  return {start:draw,act,rules:'<p>100枚で開始。10局後のチップを競います。絵札は10、Aは1か11。21を超えると負けです。ディーラーは17以上で止まります。</p><p>ヒットで1枚、スタンドで終了。最初の2枚ならダブルで倍賭けして1枚だけ引けます。同じ点の2枚は一度だけ分割でき、Aの分割後は各1枚までです。</p><p>勝てば賭け分と同額の利益、最初の2枚で21なら利益は1.5倍（分割後を除く）。同点は返却。10枚未満で終了します。チップはゲーム専用です。</p>'};
};

games.memory=()=>{
  const ids=shuffle(range(13)).slice(0,10);
  const cards=shuffle(ids.flatMap(c=>[c,c+13])),up=[],found=new Set(),memo=new Set(),pts=[0,0];
  let turn=0,msg='同じ数字を2枚そろえよう',busy=false;
  function draw(){
    render(seats(pts.map(n=>n+' 組'),turn)+line(msg)+`<div class="memoryGrid">${cards.map((c,i)=>
      found.has(i)?'<div class="hole">✓</div>':up.includes(i)?card(c):card(-1,!turn&&!busy?'m'+i:'','',`${i+1}番の札`)).join('')}</div>`);
  }
  function choose(){
    const options=range(20).filter(i=>!found.has(i)&&!up.includes(i));
    const known=options.filter(i=>memo.has(i));
    const same=known.find(i=>(up.length?up:known).some(j=>j!==i&&rank(cards[i])===rank(cards[j])));
    return same??pick(options.filter(i=>!memo.has(i)))??pick(options);
  }
  function flip(i){
    if(found.has(i)||up.includes(i))return;
    up.push(i);if(Math.random()<.72)memo.add(i);
    if(up.length===1){
      msg=players[turn]+'　'+nameCard(cards[i])+' と同じ数字は？';draw();
      if(turn)later(()=>flip(choose()),680);return;
    }
    busy=true;const ok=rank(cards[i])===rank(cards[up[0]]);
    msg=ok?'そろった！　続けてもう1組':'違う数字です。交代します';draw();
    later(()=>{
      if(ok){pts[turn]++;up.forEach(v=>found.add(v));beep(880)}
      else turn^=1;
      up.length=0;busy=false;msg=players[turn]+' の番　2枚選びます';draw();
      if(found.size===20)finish(pts[0]===5?'引き分け':players[+(pts[0]<5)]+' の勝ち',pts.join(' 対 ')+' 組',pts[0]>5);
      else if(turn)later(()=>flip(choose()),550);
    },ok?670:1150);
  }
  return {start:draw,act:s=>{if(!turn&&!busy)flip(+s.slice(1))},rules:'<p>2枚めくって、同じ数字なら1組獲得。続けてめくれます。外れたら交代。全10組を取り終えたとき、多く集めた方の勝ちです。</p>'};
};

games.oldmaid=()=>{
  const stock=shuffle(range(53)),h=range(4).map(()=>[]),out=[];
  let turn=0,msg='左隣の手札から1枚選びます',recent=[];
  function add(i,c){
    const pair=h[i].find(x=>c!==52&&x!==52&&rank(c)===rank(x));
    if(pair===undefined){h[i].splice(rand(h[i].length+1),0,c);return false}
    take(h[i],pair);recent=[pair,c];return true;
  }
  stock.forEach((c,i)=>add(i%4,c));recent=[];
  function neighbor(i){do{i=(i+1)%4}while(!h[i].length);return i}
  function draw(){
    const target=neighbor(turn);
    render(seats(h.map((a,j)=>a.length?a.length+'枚':(out.indexOf(j)+1)+'位'),turn)+
      `<div class="drawrow">${players[target]} の手札　${!turn?'▼ 1枚引く':''}<div class="hand">${h[target].map((_,j)=>card(-1,!turn?'p'+j:'','',`左から${j+1}枚目を引く`)).join('')}</div></div>`+
      line(msg)+`<div class="pair">${recent.length?miniHand(recent):'同じ数字は自動で捨てます'}</div><div>あなたの手札</div>`+miniHand(h[0]));
  }
  function run(){
    for(const i of [turn,neighbor(turn),0,1,2,3])if(!h[i].length&&!out.includes(i))out.push(i);
    if(out.length===3){
      const loser=h.findIndex(a=>a.length);turn=loser;draw();
      finish(players[loser]+' にジョーカーが残りました',out.concat(loser).map((i,j)=>`${j+1}位　${players[i]}`).join('<br>'),loser!==0);return;
    }
    if(!h[turn].length)turn=neighbor(turn);
    draw();if(turn)later(()=>pull(rand(h[neighbor(turn)].length)),570);
  }
  function pull(j){
    const target=neighbor(turn),c=h[target].splice(j,1)[0];if(c===undefined)return;
    const pair=add(turn,c);
    msg=`${players[turn]} が ${players[target]} から ${!target||!turn?nameCard(c):'1枚'} 引きました${pair?'。ペア成立！':''}`;
    if(!pair)recent=[];
    if(!h[target].length)out.push(target);
    if(!h[turn].length)out.push(turn);
    turn=neighbor(turn);run();
  }
  return {start:run,act:s=>{if(!turn)pull(+s.slice(1))},rules:'<p>相手の裏向きの札を1枚選びます。数字のペアは自動で捨て、手札がなくなれば上がり。上がった人を飛ばして、最後にジョーカーを持っていた人だけが負けです。</p>'};
};

games.pageone=()=>{
  const stock=deck(),h=deal(4,5,stock),used=[];
  let turn=0,table=[],say=false,lock=false,msg='好きな札を出してマークを決めます',tricks=0;
  const valid=c=>!table.length||suit(c)===suit(table[0].c);
  const power=c=>rank(c)||13;
  const can=()=>h[turn].some(valid);
  function draw(){
    render(seats(h.map(a=>a.length+'枚'),turn)+
    `<div class="trick"><div>${table.length?'この回のマーク　'+suits[suit(table[0].c)]:'親が最初の1枚を出します'}　山札 ${stock.length}枚</div>
    <div class="trickcards">${!table.length?'<span class="empty">♠</span><span class="empty">♥</span><span class="empty">♦</span><span class="empty">♣</span>':''}${table.map(t=>`<div>${card(t.c)}${players[t.i]}</div>`).join('')}</div></div>`+
    line(msg)+ops(!turn&&!lock&&!can()?mainBtn('pull','出せるまで引く'):
    !turn&&!lock&&h[0].length===2?btn('say',say?'✓ 宣言済み':'ページワン！',!say,'primary')+'<span>宣言してから出そう</span>':
    `<span>${turn||lock?'':table.length?'同じマークを出します':'あなたが親です'}</span>`)+hand(h[0],c=>!turn&&!lock&&valid(c)));
  }
  function pullOne(){
    if(!stock.length)stock.push(...shuffle(used.splice(0)));
    if(!stock.length)return false;
    h[turn].push(stock.pop());return true;
  }
  function drawUntil(){
    let n=0;while(!can()&&pullOne())n++;
    h[turn].sort((a,b)=>a-b);
    msg=players[turn]+' が '+n+' 枚引きました';say=false;
    if(!can()){finish('山札が尽きました','同じマークが残っていないため引き分けです。',false);return}
    draw();if(turn)later(cpu);
  }
  function cpu(){
    if(!can()){drawUntil();return}
    say=true;
    const options=h[turn].filter(valid).sort((a,b)=>power(b)-power(a));
    play(options[0]);
  }
  function run(){draw();if(turn)later(cpu,460)}
  function play(c){
    if(lock||!valid(c)||!h[turn].includes(c))return;
    take(h[turn],c);table.push({i:turn,c});
    msg=players[turn]+' が '+nameCard(c)+' を出しました';
    if(!h[turn].length){lock=true;draw();finish(players[turn]+' の勝ち',nameCard(c)+' で上がりました。',!turn);return}
    if(h[turn].length===1){
      if(say)msg=players[turn]+'「ページワン！」';
      else{let n=0;while(n<2&&pullOne())n++;msg='宣言を忘れました。罰札 '+n+' 枚'}
    }
    say=false;
    if(table.length===4){
      turn=table.reduce((a,b)=>power(a.c)>power(b.c)?a:b).i;
      lock=true;msg+='　次の親は '+players[turn];draw();tricks++;
      if(tricks>=60){finish('60回で終了','決着がつかなかったため引き分けです。',false);return}
      later(()=>{used.push(...table.map(x=>x.c));table=[];lock=false;msg=players[turn]+' がマークを決めます';run()},1200);
    }else {turn=(turn+1)%4;run()}
  }
  return {start:run,act(s){
    if(turn||lock)return;
    if(s==='pull')drawUntil();else if(s==='say'){say=true;draw()}else play(+s.slice(1));
  },rules:'<p>5枚ずつ配り、先に手札をなくした人が勝ちです。親が出した札と同じマークを出します。出せなければ、出るまで山札を引きます。</p><p>4人が出すと一番強い札を出した人が次の親です。Aが最強、続いてKから2の順です。</p><p>残り2枚のときは、出す前に「ページワン！」を押してください。宣言を忘れると2枚追加されます。山札が切れたら前の回までの札を再利用し、出せる札が尽きるか60回で引き分けです。</p>'};
};
