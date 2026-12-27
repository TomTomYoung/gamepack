"use strict";

// The last card of each pile is exposed. Buried cards below 'down' are face down.
const redSuit = c => [1,2].includes(suit(c));
function makePatience(kind,level=1) {
  const spider=kind==='spider', free=kind==='freecell';
  const stock=spider?shuffle(range(104).map(i=>i%(13*level))):deck();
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

function solitaire(kind){
  const key='table.'+kind,spider=kind==='spider',free=kind==='freecell';
  const modeKey='mode.'+kind;
  const options=free?[1]:spider?[1,2,4]:[1,3];
  const levels=options.map(n=>btn('mode'+n,n+(spider?'種類':'枚めくり'))).join('');
  const data=read(key,null),level=read(modeKey,1);
  const resumed=data?.s?.kind===kind&&options.includes(data.s.level)&&data.initial;
  let s=resumed?data.s:makePatience(kind,options.includes(level)?level:1);
  let initial=resumed?data.initial:structuredClone(s);
  const history=resumed?data.history:[];
  let selected='',tip='',note=resumed?'前回の続きです。':'',drag=null;
  const field=$('#field');
  const rules=free?
    '<p>右上の組札に、同じマークをAからKまで順に集めます。左上のフリーセル4枠には、1枚ずつ一時的に置けます。</p><p>場では赤黒交互に数字を1つずつ下げます。空の列にはどの札でも置けます。列の途中を選ぶと並んだ札をまとめて運べます。上限は空き枠の数に1を足した枚数です。移動先以外に空き列があれば、1列につき上限が2倍になります。</p>':
    spider?'<p>同じマークでKからAまで降順に並べると自動で取り除かれます。8組でクリア。1種類・2種類・4種類から選べます。</p><p>場ではマークに関係なく1つ小さい数字を重ねられます。まとめて動かせるのは同じマークの連番だけです。空き列はどの札でも埋められます。</p><p>空き列がない時に山札を押すと10列に各1枚配ります。</p>':
    '<p>同じマークのAからKを右上に集めます。場では数字が1つ小さい逆の色の札を重ねます。空き列にはKから始まる札だけを置けます。</p><p>左上の山札を押してめくり、右隣の一番上の札を使います。山が空になったら何度でも戻せます。組札から場へ戻すこともできます。1枚めくりと3枚めくりを選べます。</p>';
  function persist(){
    save(key,s.steps&&!patienceComplete(s)?{s,initial,history}:null);
  }
  function record(move){
    const before=structuredClone(s);
    if(!move())return false;
    history.push(before);if(history.length>150)history.shift();
    selected=tip=note='';persist();draw();
    if(patienceComplete(s)){
      finish('クリア！',s.steps+' 手で'+(spider?'8組をそろえました。':'全52枚を組札に集めました。'),true);
    }
    return true;
  }
  function title(k){
    if(k==='w')return 'めくった札';
    return k[0]==='t'?(+k[1]+1)+'列目':k[0]==='f'?suits[+k[1]]+'の組札':'空き枠'+(+k[1]+1);
  }
  function face(c){
    if(c===-1)return '<span class="weave"></span>';
    const symbol=suits[suit(c)],r=ranks[rank(c)];
    return `<span class="corner">${r}<i>${symbol}</i></span><strong>${symbol}</strong><span class="mirror">${r}</span>`;
  }
  function slot(k,targets,i){
    const a=s.piles[k],pile=i!==undefined,src=pile?k+':'+i:k;
    const c=pile?a[i]:a.at(-1),empty=c===undefined,top=!pile||i===a.length-1;
    const hidden=pile&&i<s.down[k],goal=k[0]==='f';
    const highlight=selected===src||(pile&&selected.startsWith(k+':')&&+selected.split(':')[1]<i);
    const cls=[hidden?'down':redSuit(c)?'ruby':'',empty?'vacant':'',highlight?'source':'',
      targets.includes(k)&&top?'target':'',tip===k&&top?'tip':'',top?'top':''].join(' ');
    const label=title(k)+' '+(empty?'空き':hidden?'裏向き':nameCard(c));
    const content=empty?(goal?suits[+k[1]]:k[0]==='r'?'＋':kind==='klondike'&&k[0]==='t'?'K':''):face(hidden?-1:c);
    return `<button class="scard ${cls}" data-place="${k}" data-act="${src}" aria-label="${label}" ${hidden?'disabled':''}>${content}</button>`;
  }
  function draw(){
    const targets=selected?patienceTargets(s,selected):[],n=patienceSource(s,selected).length;
    const msg=note||(selected?targets.length?`${n}枚を選択中。光った場所に置けます`:'この札を移せる場所がありません':
      free?'動かす札を選び、置き先を押します。Aは右上へ':spider?'同じマークを K から A までつなぎます':'左上の山札をめくるか、場の札を動かします');
    const stock=`<button class="scard stockpile ${s.stock.length?'down':'vacant'} ${tip==='stock'?'tip':''}" data-act="stock" aria-label="山札 残り${s.stock.length}枚" ${s.stock.length||s.piles.w.length?'':'disabled'}>${s.stock.length?face(-1)+`<b>${s.stock.length}</b>`:'↻'}</button>`;
    const trail=s.level===3?s.piles.w.slice(-3,-1):[];
    const fan=trail.map(c=>`<span class="scard ${redSuit(c)?'ruby':''}">${face(c)}</span>`).join('');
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
      <div class="soltools"><div>${btn('undo','↶ 戻す',history.length>0)}${btn('hint','ヒント')}${!spider?btn('auto','組札へ',auto):''}</div>
      <div>${!free?btn('mode',s.level+(spider?'種類':'枚めくり')):''}<b>${s.steps} 手</b></div></div>
      <div class="solheads"><span>${free?'フリーセル':spider?'山札　残り'+s.stock.length/10+'回':'山札 ／ めくり札'}</span><span>${spider?'完成':'組札'}　${done}</span></div>
      <div class="soltop">${left}<span class="between"></span>${right}</div>
      <div class="solcols">${cols}</div>${line(msg)}</div>`);
  }
  function move(from,to){
    if(!record(()=>patienceMove(s,from,to))){
      note='ここには置けません。光った場所を選んでください';draw();
    }
  }
  function act(cmd){
    if(cmd==='undo'){
      if(history.length){s=history.pop();selected=note=tip='';persist();draw()}
      return;
    }
    if(cmd==='retry'){
      dialog.close();s=structuredClone(initial);history.length=0;selected=tip=note='';persist();draw();return;
    }
    if(cmd==='mode'){
      show('配り方を選ぶ','選んだ設定で新しいゲームを始めます。',levels+btn('close','戻る'));return;
    }
    if(cmd.startsWith('mode')){
      save(modeKey,+cmd.slice(4));save(key,null);openGame();return;
    }
    if(cmd==='auto'){record(()=>patienceAuto(s));return}
    if(cmd==='stock'){
      if(!record(()=>patienceDraw(s))){note='先に空き列を埋めてください';draw()}
      return;
    }
    if(cmd==='hint'){
      const hint=patienceHint(s);
      tip=hint?.to||'';selected='';note='動かせる札がありません。「戻す」か「最初から」を使えます。';
      if(hint?.src==='stock'){tip='stock';note='山札を押してみましょう'}
      else if(hint){
        selected=hint.src;
        note=nameCard(patienceSource(s,selected)[0])+' → '+title(hint.to)+'。黄色い枠を押して移動';
      }
      draw();return;
    }
    const k=cmd.split(':')[0];
    note=tip='';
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
    else{selected=from;tip='';note='';draw()}
  }
  function keydown(e){
    if(dialog.open||game.ended)return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();act('undo')}
    if(e.key==='Escape'){stopDrag();selected=note=tip='';draw()}
  }
  return {
    start(){
      field.onpointerdown=startDrag;field.onpointermove=dragMove;
      field.onpointerup=drop;field.onpointercancel=stopDrag;
      document.addEventListener('keydown',keydown);draw();
    },
    act,newDeal(){save(key,null)},
    resetDialog(){show('配り直す','今の手順がリセットされます。',btn('close','戻る')+btn('retry','同じ配札')+mainBtn('again','新しい配札'))},
    destroy(){
      stopDrag();document.removeEventListener('keydown',keydown);
      field.onpointerdown=field.onpointermove=field.onpointerup=field.onpointercancel=null;
    },
    rules:rules+'<p>札→置き先の順に押すか、ドラッグします。「ヒント」は今できる手の一例です。'+(spider?'':'同じ札を続けて押すと、置けるときは組札へ。「組札へ」で今送れる札をまとめて移します。')+'「戻す」は150手まで。中断した盤面はこのブラウザに自動保存します。</p>'
  };
}
for(const name of ['freecell','klondike','spider'])games[name]=()=>solitaire(name);
