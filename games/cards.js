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
  const r=cardSettings.get('blackjack');
  let shoe=[],chips=r.chips,bet=10,phase='bet',msg='賭けるチップを選びます',bank=[],hands=[],i=0,round=1,insurance=0,before=chips;
  const points=c=>Math.min(10,rank(c)+1);
  const hard=a=>sum(a.map(points));
  const soft=a=>hard(a)<=11&&a.some(c=>!rank(c));
  const total=a=>hard(a)+(soft(a)?10:0);
  const natural=a=>a.length===2&&total(a)===21;
  const charlie=a=>r.charlie&&a.length>=5&&total(a)<=21;
  const done=p=>total(p.a)>=21||charlie(p.a)||p.aceLock;
  const first=p=>p.a.length===2&&chips>=p.bet;
  const canDouble=p=>r.double&&first(p)&&(hands.length===1||r.das)&&
    (r.double===1||total(p.a)>=(r.double===2?9:10)&&total(p.a)<=11);
  const canSplit=p=>r.split&&first(p)&&hands.length<r.max&&
    (r.split===1?points(p.a[0])===points(p.a[1]):rank(p.a[0])===rank(p.a[1]));
  const canQuit=p=>r.surrender&&hands.length===1&&p.a.length===2;
  function draw(){
    const show=phase!=='play'&&phase!=='insurance',p=hands[i];
    let controls='';
    if(phase==='play')controls=ops(mainBtn('hit','ヒット'),btn('stand','スタンド'),
      r.double?btn('double','ダブル',canDouble(p)):'',
      r.split?btn('split','スプリット',canSplit(p)):'',
      r.surrender?btn('surrender','サレンダー',canQuit(p)):'');
    else if(phase==='insurance')controls=ops(btn('insure','保険に入る（'+bet/2+'枚）',chips>=bet/2),mainBtn('decline','見送る'));
    else if(phase==='bet')controls=ops(...[10,20,50].map(x=>btn('b'+x,x,chips>=x,'chip '+(bet===x?'picked':''))),mainBtn('deal',bet+' 枚で配る',chips>=bet));
    const table=!bank.length?'':show?total(bank):points(bank[0])+' ＋ ？';
    const bets=hands.map((h,j)=>'<div class="'+(j===i&&!show?'playing':'')+'">あなた'+(hands.length>1?' '+(j+1):'')+
      '　'+total(h.a)+'　'+(h.note||'×'+h.bet)+topCards(h.a)+'</div>').join('');
    render(seats(['第 '+round+' 局',chips+' 枚',hands.length?sum(hands.map(x=>x.bet))+insurance+' 枚':'—'],-1,['ラウンド','手持ち','この局'])+
      '<div class="bj '+(bank.length?'':'waiting')+'"><div class="bank">ディーラー　'+table+
      topCards(!bank.length?[-1,-1]:show?bank:[bank[0],-1])+'</div><div class="bets">'+
      (bets||'<strong>BLACKJACK<br><small>A は 1 または 11　絵札は 10</small></strong>')+'</div></div>'+line(msg)+controls);
  }
  function settle(){
    const d=total(bank);
    if(insurance&&natural(bank))chips+=insurance*3;
    for(const p of hands){
      const t=total(p.a),bj=hands.length===1&&natural(p.a),five=charlie(p.a);
      let payout=0;
      if(p.quit)payout=p.bet/2;
      else if(t>21||(!bj&&natural(bank)))payout=0;
      else if(bj&&!natural(bank))payout=p.bet+p.bet*r.payout/10;
      else if(five||d>21||t>d)payout=p.bet*2;
      else if(t===d)payout=p.bet;
      chips+=payout;
      p.note=p.quit?'サレンダー':payout===0?'負け':payout===p.bet?'引き分け':bj?'BJ！':five?'5枚勝ち':'勝ち';
    }
    msg=hands.map(p=>p.note).join('・')+(insurance?(natural(bank)?'・保険的中':'・保険失効'):'')+
      '　'+(chips>before?'+':'')+(chips-before)+' 枚';
    phase='bet';if(bet>chips)bet=10;
    draw();
    if(chips<10||round>=r.rounds)finish(chips<10?'チップ切れ':r.rounds+'局終了',
      '手持ちは '+chips+' 枚です。開始時から '+(chips>r.chips?'+':'')+(chips-r.chips)+' 枚。',chips>r.chips,chips);
  }
  function dealer(){
    const must=total(bank)<17||r.soft&&total(bank)===17&&soft(bank);
    if(hands.some(x=>total(x.a)<=21&&!charlie(x.a))&&must){bank.push(shoe.pop());draw();later(dealer,430)}
    else settle();
  }
  function next(){
    while(i<hands.length&&done(hands[i]))i++;
    if(i===hands.length){phase='dealer';msg='ディーラーの番';draw();later(dealer,450)}
    else {msg=(hands.length>1?i+1+'手目　':'')+'もう1枚引くか、ここで止めるか選びます';draw()}
  }
  function peek(){
    phase='play';
    if(natural(bank)||natural(hands[0].a))settle();else next();
  }
  function act(s){
    if(phase==='bet'){
      if(s!=='deal'){
        const amount=+s.slice(1);
        if(['b10','b20','b50'].includes(s)&&chips>=amount){bet=amount;draw()}
        return;
      }
      if(chips<bet)return;
      if(hands.length)round++;
      before=chips;insurance=0;chips-=bet;
      shoe=r.decks===1?deck():shuffle(range(52*r.decks).map(c=>c%52));
      hands=[{a:shoe.splice(0,2),bet}];bank=shoe.splice(0,2);i=0;
      if(r.insurance&&rank(bank[0])===0&&chips>=bet/2){
        phase='insurance';msg='相手が初手21なら、保険に使ったチップの3倍が戻ります';draw();
      }else peek();
      return;
    }
    if(phase==='insurance'){
      if(s==='insure'&&chips>=bet/2){insurance=bet/2;chips-=insurance}
      else if(s!=='decline')return;
      peek();return;
    }
    if(phase!=='play')return;
    const p=hands[i];
    if(s==='surrender'&&canQuit(p)){p.quit=true;settle();return}
    if(s==='split'&&canSplit(p)){
      chips-=p.bet;
      const aceLock=r.aces&&rank(p.a[0])===0;
      hands.splice(i+1,0,{a:[p.a.pop(),shoe.pop()],bet:p.bet,aceLock});
      p.a.push(shoe.pop());p.aceLock=aceLock;next();return;
    }
    if(s==='double'&&canDouble(p)){chips-=p.bet;p.bet*=2}
    else if(!['hit','stand'].includes(s))return;
    if(s!=='stand')p.a.push(shoe.pop());
    if(s!=='hit')i++;
    next();
  }
  return {start:draw,act,settings:r,get rules(){
    return '<p>'+r.chips+'枚で開始。'+r.rounds+'局後のチップを競います。絵札は10、Aは1か11。21を超えると負けです。ディーラーは17以上で止まります'+
      (r.soft?'（Aを11と数える17はもう1枚）':'')+'。</p>'+
      '<p>ヒットで1枚、スタンドで終了。勝てば賭け分と同額の利益、最初の2枚で21なら利益は'+r.payout/10+
      '倍（分割後を除く）。同点は返却。10枚未満で終了します。チップはゲーム専用です。</p>'+cardSettings.details('blackjack',r);
  }};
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
  const r=cardSettings.get('oldmaid'),n=r.count,dir=r.reverse?-1:1;
  const stock=shuffle(range(r.mode?52:53)),h=range(n).map(()=>[]),out=[];
  const hidden=r.mode===1?stock.pop():r.mode===2?stock.splice(stock.findIndex(c=>rank(c)===11),1)[0]:null;
  let turn=r.first?rand(n):0,msg=(r.reverse?'右':'左')+'隣の手札から1枚選びます',recent=[],fast=false;
  const red=c=>[1,2].includes(suit(c));
  function add(i,c){
    const pair=h[i].find(x=>c!==52&&x!==52&&rank(c)===rank(x)&&(!r.color||red(x)===red(c)));
    if(pair===undefined){h[i].splice(rand(h[i].length+1),0,c);return false}
    take(h[i],pair);recent=[pair,c];return true;
  }
  stock.forEach((c,i)=>add(i%n,c));recent=[];
  function neighbor(i){do{i=(i+dir+n)%n}while(!h[i].length);return i}
  function draw(){
    const target=neighbor(turn),ended=out.length===n-1;
    const row=ended?'<div class="drawrow">'+players[turn]+'に残った札'+topCards(h[turn])+
      (hidden==null?'':'最初に抜いた札'+topCards([hidden]))+'</div>':
      '<div class="drawrow">'+players[target]+' の手札　'+(!turn?'▼ 1枚引く':'')+
      '<div class="hand">'+h[target].map((_,j)=>card(-1,!turn?'p'+j:'','', '左から'+(j+1)+'枚目を引く')).join('')+'</div></div>';
    render(seats(h.map((a,j)=>a.length?a.length+'枚':(out.indexOf(j)+1)+'位'),turn)+row+line(msg)+
      (ended?'':'<div class="pair">'+(recent.length?miniHand(recent):(r.color?'同じ色・同じ数字':'同じ数字')+'のペアを自動で捨てます')+'</div>'+
        (out.includes(0)?ops(btn('fast',fast?'通常の速さに戻す':'早送り')):'<div>あなたの手札</div>'+miniHand(h[0]))));
  }
  function run(){
    for(const i of range(n))if(!h[i].length&&!out.includes(i))out.push(i);
    if(out.length===n-1){
      const loser=h.findIndex(a=>a.length);turn=loser;
      const reason=(hidden===null?'ジョーカー':nameCard(h[loser][0]))+'が残りました';
      msg=players[loser]+'に'+reason;draw();
      finish(msg,(hidden===null?'':'抜いた札は '+nameCard(hidden)+' でした。<br>')+
        out.concat(loser).map((i,j)=>(j+1)+'位　'+players[i]).join('<br>'),loser!==0);return;
    }
    if(!h[turn].length)turn=neighbor(turn);
    if(r.mix)shuffle(h[neighbor(turn)]);
    draw();if(turn)later(()=>pull(rand(h[neighbor(turn)].length)),fast?75:570);
  }
  function pull(j){
    const target=neighbor(turn);
    if(!Number.isInteger(j)||j<0||j>=h[target].length)return;
    const c=h[target].splice(j,1)[0],pair=add(turn,c);
    const again=pair&&r.bonus&&h[turn].length;
    msg=players[turn]+' が '+players[target]+' から '+(!target||!turn?nameCard(c):'1枚')+' 引きました'+
      (pair?'。ペア成立！':'')+(again?'　もう1枚':'');
    if(!pair)recent=[];
    else if(r.secret&&turn&&target)recent=[-1,-1];
    if(!h[target].length)out.push(target);
    if(!h[turn].length)out.push(turn);
    if(!again)turn=neighbor(turn);
    run();
  }
  return {start:run,act(s){
    if(s==='fast'&&out.includes(0)){fast=!fast;draw()}
    else if(!turn&&/^p[0-9]+$/.test(s))pull(+s.slice(1));
  },settings:r,get rules(){
    return '<p>相手の裏向きの札を1枚選びます。'+(r.color?'色と数字':'数字')+'のペアは自動で捨て、手札がなくなれば上がり。上がった人を飛ばして、最後に'+
      ['ジョーカー','最初に抜いた札と対になる札','残ったQ'][r.mode]+'を持っていた人だけが負けです。</p>'+cardSettings.details('oldmaid',r);
  }};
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
