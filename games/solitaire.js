"use strict";

// The last card of each pile is exposed. Buried cards below 'down' are face down.
const redSuit = c => [1,2].includes(suit(c));
function makePatience(kind,level=1,order) {
  const spider=kind==='spider', free=kind==='freecell';
  const stock=order?order.slice():spider?shuffle(range(104).map(i=>i%(13*level))):deck();
  const piles={},down={};
  const cols=range(free?8:spider?10:7).map(i=>'t'+i);
  const cells=free?range(4).map(i=>'r'+i):[];
  const homes=spider?[]:range(4).map(i=>'f'+i);
  for(const k of [...cells,...homes,'w'])piles[k]=[];
  cols.forEach((k,i)=>{
    const n=free?(i<4?7:6):spider?(i<4?6:5):i+1;
    piles[k]=stock.splice(0,n);down[k]=free?0:n-1;
  });
  return {kind,level,piles,down,stock,cols,cells,homes,sets:[],steps:0};
}
function patienceSequence(a,spider){
  return a.length>0&&a.every((c,i)=>i===0||(rank(a[i-1])===rank(c)+1&&
    (spider?suit(a[i-1])===suit(c):redSuit(a[i-1])!==redSuit(c))));
}
function patienceLimit(s,target){
  // An empty destination cannot double as temporary storage.
  const free=s.cells.filter(k=>!s.piles[k].length).length;
  const spaces=s.cols.filter(k=>k!==target&&!s.piles[k].length).length;
  return (free+1)*2**spaces;
}
function patienceSource(s,from){
  const [k,n]=from.split(':'),pile=s.piles[k];
  if(!pile?.length||k[0]==='f'&&s.kind!=='klondike')return [];
  const start=n===undefined?pile.length-1:+n;
  if(start<(s.down[k]||0)||start>=pile.length)return [];
  const a=pile.slice(start);
  return patienceSequence(a,s.kind==='spider')?a:[];
}
function patienceAllowed(s,from,to){
  const src=from.split(':')[0],a=patienceSource(s,from),dest=s.piles[to];
  if(!dest||!a.length||src===to)return false;
  const c=a[0],top=dest.at(-1);
  if(to[0]==='f')return a.length===1&&suit(c)===+to[1]&&rank(c)===dest.length;
  if(to[0]==='r')return !dest.length&&a.length===1;
  if(to[0]!=='t')return false;
  if(s.kind==='freecell'&&a.length>patienceLimit(s,to))return false;
  if(!dest.length)return s.kind!=='klondike'||rank(c)===12;
  return rank(top)===rank(c)+1&&(s.kind==='spider'||redSuit(top)!==redSuit(c));
}
function patienceTargets(s,from){
  return [...s.homes,...s.cols,...s.cells].filter(k=>patienceAllowed(s,from,k));
}
function exposeCards(s){
  for(const k of s.cols){
    const a=s.piles[k];
    while(true){
      s.down[k]=Math.max(0,Math.min(s.down[k],a.length-1));
      if(s.kind!=='spider'||a.length-s.down[k]<13||!patienceSequence(a.slice(-13),true))break;
      s.sets.push(suit(a.at(-1)));a.splice(-13);
    }
  }
}
function patienceMove(s,from,to){
  if(!patienceAllowed(s,from,to))return false;
  const src=from.split(':')[0],n=patienceSource(s,from).length;
  s.piles[to].push(...s.piles[src].splice(-n));s.steps++;exposeCards(s);
  return true;
}
function patienceDraw(s){
  if(s.kind==='spider'){
    if(!s.stock.length||s.cols.some(k=>!s.piles[k].length))return false;
    for(const k of s.cols)s.piles[k].push(s.stock.pop());
    exposeCards(s);
  }else if(s.kind==='klondike'){
    if(s.stock.length){
      for(let i=0;i<s.level&&s.stock.length;i++)s.piles.w.push(s.stock.pop());
    }else if(s.piles.w.length)s.stock=s.piles.w.splice(0).reverse();
    else return false;
  }else return false;
  s.steps++;return true;
}
function patienceComplete(s){
  return s.kind==='spider'?s.sets.length===8:s.homes.every(k=>s.piles[k].length===13);
}
// Public hint: never inspect stock order or the cards below down[k].
function patienceHint(s){
  const options=[];
  for(const k of [...s.cols,...s.cells,'w',...s.homes]){
    const a=s.piles[k];
    for(let i=a.length-1;i>=(s.down[k]??a.length-1)&&i>=0;--i){
      const src=k[0]==='t'?k+':'+i:k;
      if(!patienceSource(s,src).length)break;
      for(const to of patienceTargets(s,src)){
        const dest=s.piles[to];
        if(k[0]==='r'&&to[0]==='r'||k[0]==='t'&&i===0&&to[0]==='t'&&!dest.length)continue;
        let priority=to[0]==='f'?100:to[0]==='r'?1:dest.length?20:10;
        if(k==='w'||k[0]==='r')priority+=6;
        if(k[0]==='f')priority=-10;
        if(i===s.down[k]&&i>0)priority+=35;
        if(s.kind==='spider'&&dest.length&&suit(a[i])===suit(dest.at(-1)))priority+=25;
        options.push({src,to,priority});
      }
    }
  }
  if((s.kind==='spider'&&s.stock.length&&s.cols.every(k=>s.piles[k].length))||
      (s.kind==='klondike'&&(s.stock.length||s.piles.w.length)))options.push({src:'stock',priority:3});
  return options.sort((a,b)=>b.priority-a.priority)[0];
}
function patienceAuto(s){
  if(s.kind==='spider')return false;
  const moves=s.steps;
  for(;;){
    const k=[...s.cols,...s.cells,'w'].find(k=>{
      const c=s.piles[k].at(-1);
      return c!==undefined&&patienceAllowed(s,k,'f'+suit(c));
    });
    if(!k)break;
    patienceMove(s,k,'f'+suit(s.piles[k].at(-1)));
  }
  return s.steps!==moves;
}

// The deal, selection and spare spaces can all change between visits to Help.
function freecellRules(s,selected){
  const cells=s.cells.filter(k=>!s.piles[k].length).length;
  const empty=s.cols.filter(k=>!s.piles[k].length);
  const occupied=s.cols.find(k=>s.piles[k].length);
  const count=selected?patienceSource(s,selected).length:0;
  // A run placed on a king can start at Q. A vacant column also accepts K.
  const onCard=Math.min(12,patienceLimit(s,occupied));
  const onEmpty=empty.length?Math.min(13,patienceLimit(s,empty[0])):0;
  const blocked=count>1&&count>onCard&&count>onEmpty;
  return `<section class="fc-help">
    <div class="fc-capacity">
      <div>今の盤面<span>空き枠 ${cells}　空き列 ${empty.length}</span></div>
      ${occupied?`<div>札のある列へ<strong>${onCard}枚まで</strong></div>`:''}
      ${empty.length?`<div>空き列へ<strong>${onEmpty}枚まで</strong></div>`:''}
      ${blocked?`<p>選択中の${count}枚を動かすには、仮置きできる場所を増やしましょう。</p>`:''}
    </div>
    <h3>札の置き方</h3>
    <p>右上の組札に、マークごとにAからKまでそろえるとクリアです。左上の4枠がフリーセルです。1枠に1枚ずつ仮置きできます。</p>
    <p>場では赤と黒を交互に、数字を1つずつ下げて重ねます。札のない列（空き列）にはどの札でも置けます。</p>
    <h3>連番でも動かせないのはなぜ？</h3>
    <p>基本は一番手前の札から1枚ずつ動かします。途中の札を押すと、そこから手前までの連番を選べます。</p>
    <p>まとめて移せるのは、手前の札を空き枠や空き列によけて、<strong>1枚ずつでも同じ並びにできるとき</strong>です。</p>
    <div class="fc-example">
      <div aria-label="クラブのQ、ダイヤのJ、スペードの10をダイヤのKの上へ"><b>♣Q</b><b class="fc-red">♦J</b><b>♠10</b> を <b class="fc-red">♦K</b> の上へ</div>
      <ol>
        <li>♠10、♦Jの順に別々の枠によけます。</li>
        <li>手前に出た♣Qを♦Kに重ねます。</li>
        <li>♣Qに♦J、その上に♠10を戻します。</li>
      </ol>
      <p>空き枠が2つあれば、♣Q、♦Kの順に押すだけで、ゲームがこの手順を代行します。</p>
    </div>
    <h3>何枚まで動かせる？</h3>
    <p>空き列がなければ、上限は「空き枠の数＋1」枚です。空き枠が1つだけだと、♠10をよけた後に♦Jの置き場がなくなります。</p>
    <p>空き列には連番をまとめて仮置きできるので、使える空き列が1列増えるごとに上限が2倍になります。</p>
    <table aria-label="まとめて移せる枚数の早見表">
      <thead><tr><th scope="col">空き枠</th><th scope="col">空き列なし</th><th scope="col">空き列1つ</th></tr></thead>
      <tbody>${[0,1,2,3,4].map(n=>`<tr><th scope="row">${n}枠</th><td>${n+1}枚</td><td>${(n+1)*2}枚</td></tr>`).join('')}</tbody>
    </table>
    <p>移動先の空き列は、仮置き用には数えません。例えば空き枠が1つ、空き列が1つなら、札のある列へは4枚、その空き列へは2枚までです。</p>
    <h3>操作とヒント</h3>
  </section>`;
}

function solitaire(kind){
  const key='table.'+kind,spider=kind==='spider',free=kind==='freecell';
  const modeKey='mode.'+kind;
  const options=free?[1]:spider?[1,2,4]:[1,3];
  const levels=options.map(n=>btn('mode'+n,n+(spider?'種類':'枚めくり'))).join('');
  const data=read(key,null),level=read(modeKey,1);
  const resumed=data?.s?.kind===kind&&options.includes(data.s.level)&&data.initial;
  const filterKey='deal.'+kind,previousKey='previous.'+kind;
  const filters={any:'検証済み・おまかせ',1:'初級',2:'中級',3:'上級',random:'完全ランダム'};
  const savedFilter=read(filterKey,'any');
  let filter=Object.hasOwn(filters,savedFilter)?savedFilter:'any';
  let initial,s,deal,route=new Map();
  if(resumed){
    s=data.s;initial=data.initial;
    const entry=patienceCatalog(kind,s.level).find(d=>d.seed===data.seed);
    if(entry&&patienceKey(initial,false)===patienceKey(patienceSeeded(kind,s.level,entry.seed),false)){
      const proof=patienceProof(initial,patienceDecode(entry.code));
      if(proof){deal=entry;route=proof}
    }
  }else{
    const fresh=patienceDeal(kind,options.includes(level)?level:1,filter,read(previousKey,null));
    if(!fresh)throw Error('配札のクリア手順を確認できませんでした');
    ({initial,deal,route}=fresh);
    s=structuredClone(initial);
  }
  if(deal)save(previousKey,deal.seed);
  const history=resumed?data.history||[]:[];
  let closeStudio,selected='',tip='',note=resumed?'前回の続きです。':'',drag=null;
  let searching=false,answer=false,playing=false,job=null,report='',extended=false;
  const field=$('#field');
  const rules=
    spider?'<p>同じマークでKからAまで降順に並べると自動で取り除かれます。8組でクリア。1種類・2種類・4種類から選べます。</p><p>場ではマークに関係なく1つ小さい数字を重ねられます。まとめて動かせるのは同じマークの連番だけです。空き列はどの札でも埋められます。</p><p>空き列がない時に山札を押すと10列に各1枚配ります。</p>':
    '<p>同じマークのAからKを右上に集めます。場では数字が1つ小さい逆の色の札を重ねます。空き列にはKから始まる札だけを置けます。</p><p>左上の山札を押してめくり、右隣の一番上の札を使います。山が空になったら何度でも戻せます。組札から場へ戻すこともできます。1枚めくりと3枚めくりを選べます。</p>';
  function persist(){
    save(key,!patienceComplete(s)?{s,initial,history,seed:deal?.seed}:null);
  }
  function stopSolver(){
    clearTimeout(job);job=null;
    if(answer||searching)selected=tip=note='';
    searching=answer=playing=false;
    report='';
  }
  function record(move){
    const before=structuredClone(s);
    if(!move())return false;
    const follow=answer,automatic=playing;
    stopSolver();extended=false;
    history.push(before);if(history.length>150)history.shift();
    selected=tip=note='';persist();
    if(patienceComplete(s)){
      draw();
      const detail=s.steps+' 手で'+(spider?'8組をそろえました。':'全52枚を組札に集めました。');
      if(automatic){
        game.ended=true;
        game.result={title:'解答の再生完了',detail,record:'自動再生のため戦績には加えません。'};
        showEnd();
      }else finish('クリア！',detail,true);
    }else if(follow&&solution())offer(automatic);
    else draw();
    return true;
  }

  function chooseDeal(){
    const catalog=patienceCatalog(kind,s.level);
    const length=deal&&patienceDecode(deal.code).length;
    const details=deal?('現在は'+filters[deal.grade]+' #'+deal.id+'。難易度 '+patienceDifficulty(length,deal.expanded)+
      '（解答 '+length+'手、探索 '+deal.expanded+'盤面）'):'現在は未検証の配札です。';
    const numbers=catalog.map(d=>'<option value="'+d.id+'">'+filters[d.grade]+' #'+d.id+'</option>').join('');
    const choices=['1','2','3'].map(g=>btn('deal-'+g,filters[g],true,filter===g?'picked':'')).join('');
    show('新しい配札を選ぶ',
      '<p>'+details+'<br>選ぶと今のゲームが終了します。</p>'+
      '<h3>クリア手順を確認済み</h3><div class="dealchoices">'+choices+
      btn('deal-any','おまかせ（全'+catalog.length+'問）',true,filter==='any'?'picked':'')+'</div>'+
      '<p>各級'+catalog.length/3+'問。解答の手数と、1手あたりに調べた盤面数から、同じルール内で難易度をつけています。</p>'+
      '<div class="dealnumber"><select aria-label="配札番号" id="dealnumber">'+numbers+'</select>'+btn('numbered','番号で開始')+'</div>'+
      '<div class="dealrandom">'+btn('deal-random','完全ランダム',true,filter==='random'?'picked':'')+'<span>解けない場合があります</span></div>',
      btn('close','今のゲームに戻る'));
    if(deal)$('#dealnumber').value=deal.id;
  }
  function changeDeal(nextFilter,mode,number){
    const fresh=patienceDeal(kind,mode,nextFilter,deal?.seed,number);
    if(!fresh){
      show('配札を開始できません','手順を確認できませんでした。今のゲームを続けます。');
      return;
    }
    stopSolver();dialog.close();
    ({initial,deal,route}=fresh);
    s=structuredClone(initial);history.length=0;selected=tip=note='';extended=false;
    filter=number?String(deal.grade):nextFilter;
    save(filterKey,filter);save(modeKey,mode);
    if(deal)save(previousKey,deal.seed);
    persist();draw();scrollTo(0,0);
  }
  function solution(){
    return route.get(patienceKey(s,false));
  }
  function showHint(hint){
    selected=tip='';
    if(!hint)note='動かせる札がありません。「戻す」か「最初から」を使えます。';
    else if(hint.src==='stock'){
      tip='stock';note=spider?'山札から10枚配ります':s.stock.length?'山札をめくります':'めくった札を山に戻します';
    }else{
      selected=hint.src;tip=hint.to;
      const a=patienceSource(s,selected);
      note=title(selected.split(':')[0])+'の'+nameCard(a[0])+(a.length>1?'から'+a.length+'枚':'')+' → '+title(tip);
    }
  }
  function offer(auto=false){
    const next=solution();
    if(!next)return;
    answer=true;playing=auto;
    showHint(next.moves[next.index]);draw();
    if(auto)job=setTimeout(playStep,350);
  }
  function playStep(){
    if(!playing)return;
    if(dialog.open||document.hidden){job=setTimeout(playStep,200);return}
    const next=solution();
    if(!next||!record(()=>patienceApply(s,next.moves[next.index]))){
      stopSolver();report='手順を再確認してください';draw();
    }
  }
  function solve(){
    stopSolver();selected=tip=note='';
    if(solution()){offer();return}
    searching=true;draw();
    const options=extended?{maxNodes:40000,maxSeen:160000,maxMs:12000}:{};
    const it=patienceSearch(structuredClone(s),{...options,routes:route});
    function work(){
      const until=performance.now()+8;
      let step;
      do step=it.next();while(!step.done&&performance.now()<until);
      if(!step.done){
        field.querySelector('.solprogress').textContent=step.value+' 盤面を探索中';
        job=setTimeout(work,0);return;
      }
      const {status,moves}=step.value;
      searching=false;job=null;
      if(status==='solved'){
        const proof=patienceProof(s,moves);
        if(proof){
          for(const [k,v] of proof)route.set(k,v);
          offer();return;
        }
        report='手順を再生できませんでした';
      }else if(status==='exhausted')report='今の盤面は解なし。「戻す」で再挑戦';
      else{
        extended=true;
        report=(status==='timeout'?'時間切れ':'探索上限')+'・解けるかは未判定';
      }
      draw();
    }
    job=setTimeout(work,0);
  }
  function guide(){
    if(searching)return '<span class="solprogress" role="status">解答を探索中…</span>'+btn('stop','中止');
    if(answer){
      const next=solution();
      return '<span role="status">解答　残り'+(next.moves.length-next.index)+'手</span>'+
        (playing?btn('pause','一時停止'):btn('step','1手進む')+mainBtn('play','自動再生'))+btn('stop','閉じる');
    }
    const grade=deal?filters[deal.grade]+' #'+deal.id:'ランダム';
    return btn('deals','配札　'+grade+' ▾')+
      '<span role="status">'+(report||(deal?'初期配札は検証済み':'クリア保証なし'))+'</span>'+
      btn('solve',(extended?'再探索':'解答')+(free?'':'（裏札も使用）'));
  }
  function title(k){
    if(k==='w')return 'めくった札';
    return k[0]==='t'?(+k[1]+1)+'列目':k[0]==='f'?suits[+k[1]]+'の組札':'空き枠'+(+k[1]+1);
  }
  function face(c,covered=false){
    if(c===-1)return '<span class="weave"></span>';
    return freecellDeck.face(c,covered);
  }
  function slot(k,targets,i){
    const a=s.piles[k],pile=i!==undefined,src=pile?k+':'+i:k;
    const c=pile?a[i]:a.at(-1),empty=c===undefined,top=!pile||i===a.length-1;
    const hidden=pile&&i<s.down[k],goal=k[0]==='f';
    const highlight=selected===src||(pile&&selected.startsWith(k+':')&&+selected.split(':')[1]<i);
    const cls=[hidden?'down':redSuit(c)?'ruby':'',empty?'vacant':'',highlight?'source':'',
      targets.includes(k)&&top?'target':'',tip===k&&top?'tip':'',top?'top':''].join(' ');
    const label=title(k)+' '+(empty?'空き':hidden?'裏向き':nameCard(c));
    let content;
    if(!empty)content=face(hidden?-1:c,!top);
    else if(goal)content=freecellDeck.homes[+k[1]];
    else content=k[0]==='r'?'＋':kind==='klondike'&&k[0]==='t'?'K':'';
    return `<button class="scard ${cls}" data-place="${k}" data-act="${src}" aria-label="${label}" ${hidden?'disabled':''}>${content}</button>`;
  }
  function draw(){
    const targets=selected?patienceTargets(s,selected):[],n=patienceSource(s,selected).length;
    const heading=tip&&note?note:free?'フリーセル':spider?'山札　残り'+s.stock.length/10+'回':'山札 ／ めくり札';
    const msg=tip?(playing?'自動再生中です。「一時停止」で手順を確認できます。':'黄色い枠を押すと、この手を進められます。'):note||(selected?targets.length?`${n}枚を選択中。光った場所に置けます`:'この札を移せる場所がありません':
      free?'動かす札を選び、置き先を押します。Aは右上へ':spider?'同じマークを K から A までつなぎます':'左上の山札をめくるか、場の札を動かします');
    const stock=`<button class="scard stockpile ${s.stock.length?'down':'vacant'} ${tip==='stock'?'tip':''}" data-act="stock" aria-label="山札 残り${s.stock.length}枚" ${s.stock.length||s.piles.w.length?'':'disabled'}>${s.stock.length?face(-1)+`<b>${s.stock.length}</b>`:'↻'}</button>`;
    const trail=s.level===3?s.piles.w.slice(-3,-1):[];
    const fan=trail.map(c=>`<span class="scard" role="img" aria-label="${nameCard(c)}">${face(c,true)}</span>`).join('');
    const left=free?s.cells.map(k=>slot(k,targets)).join(''):stock+(spider?'':`<div class="fan">${fan}${slot('w',targets)}</div>`);
    const right=spider?range(8).map(i=>`<span class="scard ${s.sets[i]===undefined?'vacant':redSuit(13*s.sets[i])?'ruby':''}">${s.sets[i]===undefined?'K':face(13*s.sets[i]+12)}</span>`).join(''):s.homes.map(k=>slot(k,targets)).join('');
    const cols=s.cols.map(k=>{
      const a=s.piles[k];
      return `<div class="stack" data-place="${k}">${a.length?a.map((c,i)=>slot(k,targets,i)).join(''):slot(k,targets)}</div>`;
    }).join('');
    const done=spider?s.sets.length+' / 8 組':sum(s.homes.map(k=>s.piles[k].length))+' / 52 枚';
    const auto=!spider&&[...s.cols,...s.cells,'w'].some(k=>{
      const c=s.piles[k].at(-1);return c!==undefined&&patienceAllowed(s,k,'f'+suit(c));
    });
    render(`<div class="patience" style="--piles:${s.cols.length}">
      <div class="solcontrols"><div class="soltools"><div>${btn('undo','↶ 戻す',history.length>0)}${btn('hint',free?'ヒント':'ヒント（表のみ）')}${!spider?btn('auto','組札へ',auto):''}</div>
      <div>${!free?btn('mode',s.level+(spider?'種類':'枚めくり')):''}<b>${s.steps} 手</b></div></div>
      <div class="solguide">${guide()}</div></div>
      <div class="solheads"><span role="status">${heading}</span><span>${spider?'完成':'組札'}　${done}</span></div>
      <div class="soltop">${left}<span class="between"></span>${right}</div>
      <div class="solcols">${cols}</div>${line(msg)}${btn('deck','カード一覧・ノード編集')}</div>`);
  }
  function move(from,to){
    if(!record(()=>patienceMove(s,from,to))){
      note='ここには置けません。光った場所を選んでください';draw();
    }
  }
  function act(cmd){
    if(cmd==='deck'){
      if(playing){clearTimeout(job);offer()}
      if(searching){stopSolver();draw()}
      closeStudio=freecellStudio(draw);return;
    }
    if(cmd==='deals'){chooseDeal();return}
    if(cmd==='numbered'){changeDeal(filter,s.level,+$('#dealnumber').value);return}
    if(cmd.startsWith('deal-')){changeDeal(cmd.slice(5),s.level);return}
    if(cmd==='solve'){solve();return}
    if(cmd==='stop'){stopSolver();draw();return}
    if(cmd==='play'){if(answer&&!playing)offer(true);return}
    if(cmd==='pause'){if(playing){clearTimeout(job);offer()}return}
    if(cmd==='step'){
      const next=solution();
      if(answer&&next)record(()=>patienceApply(s,next.moves[next.index]));
      return;
    }
    if(searching||playing){stopSolver();draw()}
    if(cmd==='undo'||cmd==='retry'||cmd==='hint')stopSolver();
    report='';
    if(cmd==='undo'){
      if(history.length){extended=false;s=history.pop();selected=note=tip='';persist();draw()}
      return;
    }
    if(cmd==='retry'){
      dialog.close();extended=false;s=structuredClone(initial);history.length=0;selected=tip=note='';persist();draw();return;
    }
    if(cmd==='mode'){
      show('配り方を選ぶ','選んだ設定で新しいゲームを始めます。',levels+btn('close','戻る'));return;
    }
    if(cmd.startsWith('mode')){
      changeDeal(filter,+cmd.slice(4));return;
    }
    if(cmd==='auto'){record(()=>patienceAuto(s));return}
    if(cmd==='stock'){
      if(!record(()=>patienceDraw(s))){note='先に空き列を埋めてください';draw()}
      return;
    }
    if(cmd==='hint'){
      showHint(patienceHint(s));draw();return;
    }
    const k=cmd.split(':')[0];
    note=tip='';
    if(answer&&tip!==k)answer=false;
    if(selected===cmd){
      const to=patienceTargets(s,selected).find(k=>k[0]==='f');
      if(to){move(cmd,to);return}
      selected='';
    }else if(selected&&patienceAllowed(s,selected,k)){
      move(selected,k);return;
    }else if(patienceSource(s,cmd).length)selected=cmd;
    else if(s.piles[k]?.length&&k.startsWith('t'))note=spider?'同じマークの連番だけまとめて動かせます':'赤と黒が交互の連番を選んでください';
    else {selected='';note=k.startsWith('f')?'同じマークのAから順に置きます':'先に動かす札を選んでください'}
    draw();
  }
  function stopDrag(){
    drag?.ghost?.remove();
    field.querySelector('.hoverPile')?.classList.remove('hoverPile');
    drag=null;
  }
  function startDrag(e){
    const el=e.target.closest('button.scard:not(:disabled)');
    if(!el||e.button!==0||!e.isPrimary||game.ended)return;
    if(playing||searching){stopSolver();draw();return}
    const src=el.dataset.act,run=patienceSource(s,src);
    if(!run.length)return;
    drag={src,x:e.clientX,y:e.clientY,el,id:e.pointerId};
  }
  function dragMove(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
      const ghost=drag.ghost=drag.el.cloneNode(true);
      ghost.classList.add('ghost');
      drag.ghost.removeAttribute('data-act');
      const n=patienceSource(s,drag.src).length;
      if(free&&n>1)ghost.innerHTML=face(patienceSource(s,drag.src)[0]);
      if(n>1)ghost.insertAdjacentHTML('beforeend',`<b>×${n}</b>`);
      field.querySelector('.patience').append(ghost);
      field.setPointerCapture(e.pointerId);
    }
    drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
    const hover=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-place]');
    field.querySelector('.hoverPile')?.classList.remove('hoverPile');
    if(hover&&patienceAllowed(s,drag.src,hover.dataset.place))hover.classList.add('hoverPile');
  }
  function drop(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.ghost){stopDrag();return}
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-place]')?.dataset.place;
    const from=drag.src;
    stopDrag();
    if(target&&patienceAllowed(s,from,target)){beep();move(from,target)}
    else{answer=false;selected=from;tip='';note='';draw()}
  }
  function keydown(e){
    if(dialog.open||game.ended||document.querySelector('#all-cards[open]'))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();act('undo')}
    if(e.key==='Escape'){stopSolver();stopDrag();selected=note=tip='';draw()}
  }
  return {
    start(){
      field.onpointerdown=startDrag;field.onpointermove=dragMove;
      field.onpointerup=drop;field.onpointercancel=stopDrag;
      document.addEventListener('keydown',keydown);persist();draw();
    },
    act,newDeal(){save(key,null)},
    resetDialog(){show('配り直す','今の手順がリセットされます。',btn('close','戻る')+btn('retry','同じ配札')+mainBtn('again','新しい配札'))},
    destroy(){
      stopSolver();stopDrag();closeStudio?.();document.removeEventListener('keydown',keydown);
      field.onpointerdown=field.onpointermove=field.onpointerup=field.onpointercancel=null;
    },
    get rules(){
      return (free?freecellRules(s,selected):rules)+'<p>札→置き先の順に押すか、ドラッグします。ヒントは見えている札だけで選ぶ一例です。'+(spider?'':'同じ札を続けて押すと、置けるときは組札へ。「組札へ」で今送れる札をまとめて移します。')+'「戻す」は150手まで。中断した盤面はこのブラウザに自動保存します。</p>'+
      '<p>「配札」から難易度を選べます。初級・中級・上級・おまかせは初期状態からのクリアを確認済みです。途中で別の手を選ぶと行き詰まる場合があります。完全ランダムでは初期状態も未検証です。</p>'+
      '<p>「解答」は現在の盤面から最後までの手順を探します。'+(free?'':'裏札と山札の順番も使います。')+'黄色い枠か「1手進む」で次の手へ。「自動再生」で最後まで進めた場合は戦績に加えません。探索が上限に達した場合はクリアできるか未判定です。</p>';
    }
  };
}
for(const name of ['freecell','klondike','spider'])games[name]=()=>solitaire(name);
