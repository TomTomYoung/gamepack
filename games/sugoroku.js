"use strict";

function islandGame(life){
  const r=sugorokuRules,art=sugorokuArt,key=life?'life':'sugoroku';
  const stateKey=key+'.journey.1',settingsKey=key+'.party';
  const opts=read(settingsKey,{count:3,humans:1,exact:false});
  let fast=!!read('journey.quick',false);
  const s=read(stateKey,null)||r.start(life,opts);
  const title=life?'夕映えの街':'宝島レース';
  const active=()=>s.people[s.turn];
  const money=r.money;
  const jobPay=['30万円 ＋ 技×10万円','75万円 ＋ 技×5万円','95万円で固定'];
  const tileText={'技':'星は技を磨くマス。給料や得点を増やそう。','縁':'ハートは思い出が増えるマス。','臨':'金貨は臨時収入のマス。','支':'赤いマイナスの金貨は出費のマス。','？':'2つの過ごし方から1つを選びます。'};
  const gateIntro={7:'給料を受け取り、住まいを選びます。',14:'給料を受け取り、誰とどう暮らすかを選びます。',21:'給料を受け取ります。暮らし方に応じて、かなえられる夢が変わります。'};
  const tileDetail=n=>{
    if(!n)return life?'仕事を選んで出発。最初の所持金は100万円です。':'サイコロを振って、宝箱を目指そう。';
    if(n===r.goal)return life?'最後の給料と到着点を受け取り、全員の到着を待ちます。':(s.exact?'ぴったり止まると勝利。余った分は折り返します。':'ここに到着、または通過すれば勝利です。');
    if(life)return gateIntro[n]?'必ず止まります。'+gateIntro[n]:tileText[r.tiles[n]];
    const [name,t]=r.race[n]||[];
    return !t?'通常マス。次の人に交代します。':name+'。'+(typeof t==='number'?Math.abs(t)+'マス'+(t>0?'進みます。':'戻ります。'):
      {rest:'次の番を1回休みます。',again:'もう一度振れます。',fork:'安全に2マス進むか、半々で5マス進むか2マス戻る道を選びます。'}[t]);
  };
  const rules=`<section class="trip-help"><h3>${title}</h3>${life?
    '<p>全員がゴールした時点で、いちばん得点が高い人の勝ちです。同点なら先に着いた人が上位です。</p>'+
    '<h3>仕事と給料</h3><p>100万円から出発。7・14・21マス目とゴールでは、出目が余っても必ず止まり、給料をもらいます。パン職人は30万円＋技×10万円、写真家は75万円＋技×5万円、鉄道員は95万円です。</p>'+
    '<p>7で住まい、14で暮らし方、21で夢を選びます。暮らし方で夢の選択肢が変わります。家を買うと資産に150万円が加わります。所持金がマイナスでも進めます。</p>'+
    '<h3>マスと得点</h3><p>星は技、ハートは思い出、金貨は臨時収入、赤いマイナス付きの金貨は出費です。？では2つの過ごし方から選びます。</p>'+
    '<p>所持金と家の価値の合計10万円ごとに1点（端数切り捨て）。技1つで2点、思い出1つで3点。さらに到着順に9・6・3・0点を足します。</p>':
    '<p>サイコロの目だけ進み、先に宝箱に着いた人が勝ちです。通常はゴールを越えても上がれます。「対戦設定」でぴったりにすると、余った数だけ折り返します。</p>'+
    '<h3>止まったマスの効果</h3><p>緑の＋は進む、赤の−は戻る、再はもう一投、休は次の番を1回休みます。？は安全に2マス進むか、半々で5マス進むか2マス戻るかの勝負です。</p>'+
    '<p>マスの効果で移動した先では、次の効果は発生しません。ほかのコマと同じ場所にも止まれます。</p>'}
    <h3>みんなで遊ぶ</h3><p>「対戦設定」で人数と、そのうち何人がこの端末で遊ぶかを選べます。残りはCPUです。盤上のマスを押すと説明を読めます。一覧に戻っても途中から再開できます。</p></section>`;
  function setup(){
    const num=(id,label,from,to,v)=>`<label>${label}<select id="${id}">${range(to-from+1).map(k=>`<option value="${k+from}" ${k+from===v?'selected':''}>${k+from}人</option>`).join('')}</select></label>`;
    show('対戦設定',`<div class="trip-options">${num('trip-total','全員で',2,4,s.people.length)}${num('trip-local','この端末で遊ぶ人',1,4,s.people.filter(p=>!p.cpu).length)}
      <p id="trip-bots"></p>${life?'':`<label>ゴールの条件<select id="trip-exact"><option value="0">通過でもOK</option><option value="1" ${s.exact?'selected':''}>ぴったり</option></select></label>`}
      <small>「対戦開始」を押すと、今の対戦を終了して新しく始めます。</small></div>`,btn('close','戻る')+mainBtn('viewPartyStart','対戦開始'));
    const a=$('#trip-total'),b=$('#trip-local');
    function refresh(){
      if(+b.value>+a.value)b.value=a.value;
      for(const o of b.options)o.disabled=+o.value>+a.value;
      $('#trip-bots').textContent='人間 '+b.value+'人 ＋ CPU '+(a.value-b.value)+'人';
    }
    a.onchange=b.onchange=refresh;refresh();
  }
  function mount(){
    const spot=n=>{
      const [x,y]=art.pos(n);
      return `<button class="trip-spot" data-act="viewTile${n}" style="left:${x/8.4}%;top:${y/6.4}%" aria-label="${n}マス目　${tileDetail(n)}"></button>`;
    };
    render(`<div class="trip-top"><strong>${title}</strong><div>
      <button data-act="viewParty">対戦設定</button><button data-act="viewLog">履歴</button><button data-act="quick"></button>
    </div></div><div class="trip-layout">
      <section class="trip-left"><div class="trip-board" aria-label="${title}の盤面">
        ${art.board(life)}${range(30).map(spot).join('')}
        ${s.people.map((p,i)=>`<div class="trip-pawn" id="trip-piece${i}">${art.face(i)}</div>`).join('')}
      </div>
      <div class="trip-guide">${life?'<span><b>7</b>住まい</span><span><b>14</b>暮らし</span><span><b>21</b>夢</span><span><b>29</b>ゴール</span>':
        '<span><b>＋</b>進む</span><span><b>−</b>戻る</span><span><b>再</b>もう一投</span><span><b>休</b>次の番</span><span><b>？</b>分かれ道</span>'}</div>
      </section>
      <section class="trip-side">
        <div id="trip-scores"></div>
        <div id="trip-panel"></div>
        <div id="trip-note" aria-live="polite"></div>
      </section></div>`);
    quickLabel();
  }
  function quickLabel(){
    const el=$('[data-act=quick]');
    el.setAttribute('aria-pressed',String(fast));
    el.textContent=fast?'早送り中':'早送り';
  }
  function tokens(){
    for(const [i,p] of s.people.entries()){
      const el=$('#trip-piece'+i),[x,y]=art.pos(p.pos),group=s.people.filter(a=>a.pos===p.pos);
      const n=group.length,k=group.indexOf(p),small=n>1;
      const dx=(!small||(n===3&&k===2))?0:(k%2?21:-21),dy=n<3?0:(k<2?-19:19);
      el.style.width=(small?5.4:8.2)+'%';
      el.style.left=(x+dx)/8.4+'%';el.style.top=(y+dy-4)/6.4+'%';
      el.classList.toggle('is-up',i===s.turn&&s.phase!=='over');
      el.style.transitionDuration=fast?'40ms':'120ms';
    }
  }
  function scores(){
    $('#trip-scores').innerHTML=s.people.map((p,i)=>{
      const turn=i===s.turn&&s.phase!=='over',job=p.job===null?'職業未定':r.jobs[p.job];
      return `<div class="trip-seat ${turn?'is-up':''}" style="--piece:${art.paint[i]}">${art.face(i)}
        <div><b>${p.name}</b>${p.cpu?'<i>CPU</i>':''}${life?`<small>${job} ${p.place?p.place+'着':p.pos+'/29'}</small>`:''}</div>
        <div><strong>${life?r.points(p)+' 点':p.skip?'休み':'あと '+(r.goal-p.pos)}</strong>
        <small>${life?money(p.cash)+'<span class="trip-stats">技 '+p.skill+'　思い出 '+p.mem+'</span>':p.pos+' / '+r.goal+' マス'}</small></div></div>`;
    }).join('');
  }
  function option(item,i){
    const kind=s.choice.kind;
    let detail=kind==='fork'?item[1]:r.effect(item);
    if(kind==='home'&&!i)detail+='　家＋150万円';
    if(kind==='job')detail='初期 '+detail+'　給料 '+jobPay[i];
    return `<button data-act="option${i}"><b>${item[0]}</b><small>${detail}</small></button>`;
  }
  function panel(){
    const p=active(),phase=s.phase,person=p.name+(p.cpu?'（CPU）':'');
    const waiting=phase==='roll',choosing=phase==='choice';
    const intro=life?'全員がゴールしたら、得点を比べます。':'宝箱に先に着いた人が勝ち！';
    let heading=person+'の番',body='',caption='';
    if(phase==='over'){
      heading='対戦終了';caption=r.rank(s)[0].p.name+'の勝ち！';
    }else if(choosing){
      heading=s.choice.title;
      body=p.cpu?`<small>${person} が選んでいます…</small>`:
        `<div class="trip-choices">${s.choice.options.map(option).join('')}</div>`;
      if(!p.cpu)caption=p.name+'　'+(life?money(p.cash)+' ・ 技 '+p.skill+' ・ 思い出 '+p.mem:'どちらかを選ぼう');
    }else{
      const face=s.dice||1;
      body=`<div class="trip-roll"><div class="trip-die ${phase==='move'&&!s.extra&&s.left===s.dice?'toss':''}">${dieFace(face)}</div>
        <button data-act="throw" ${waiting&&!p.cpu?'':'disabled'}>${waiting?p.cpu?'考え中…':'サイコロを振る':
        phase==='rest'?'ひと休み':phase==='again'?'もう一投！':phase==='pass'?'ターン終了':s.dice+' の目'}</button></div>`;
      caption=life?'次の給料 '+money(r.payday(p))+(p.property?'　家 '+money(p.property):''):
        (s.exact?'ぴったりでゴール':'ゴール通過でOK')+'　あと'+(r.goal-p.pos)+'マス';
    }
    $('#trip-panel').innerHTML=`<h2>${heading}</h2>${caption?'<div class="trip-caption">'+caption+'</div>':''}${body}`;
    $('#trip-note').innerHTML=s.log.length?`<b>${s.people[s.log[0].who].name}</b>　${s.note}`:intro;
  }
  function draw(){
    tokens();scores();panel();
  }
  function history(){
    const logs=s.log.map(({line,who})=>`<li>${art.face(who)}<div><b>${s.people[who].name}</b><br>${line}</div></li>`).join('');
    show('最近のできごと',logs?`<ol class="trip-log">${logs}</ol>`:'サイコロを振ると、ここに記録されます。');
    dialog.scrollTop=0;
  }
  function results(){
    const ranked=r.rank(s),winner=ranked[0].p;
    const results=ranked.map(({p,score},i)=>`<b>${i+1}位　${p.name}　${life?score+' 点':p.pos+' マス'}</b><br>${life?
      '資産 '+Math.floor((p.cash+p.property)/10)+'点 ＋ 技 '+p.skill*2+'点 ＋ 思い出 '+p.mem*3+'点 ＋ 到着 '+r.arrival(p)+'点':p.turns+'投'}`).join('<br>');
    finish(winner.name+'の勝ち！',results,winner===s.people[0],life?r.points(s.people[0]):undefined);
  }
  const delay={move:150,land:240,pass:1040,again:960,rest:800,roll:680,choice:1020};
  function schedule(){
    const phase=s.phase;
    if(phase==='over'||(!active().cpu&&(phase==='choice'||phase==='roll')))return;
    const ms=phase==='move'&&s.extra?180:delay[phase];
    later(()=>advance(r.auto(s)),fast?Math.floor(ms*.28):ms);
  }
  function advance(action){
    const prev=s.phase;
    if(!r.step(s,action))return;
    if(prev==='move')beep(340+active().pos*13,.06,'triangle');
    else if(prev==='roll')beep(195,.14,'triangle');
    else if(prev==='land')beep(760,.15);
    save(stateKey,s.phase==='over'?null:s);
    draw();
    if(s.phase==='over')results();else schedule();
  }
  function newDeal(){clearTimeout(timer);save(stateKey,null)}
  function act(a){
    if(a==='viewLog'){history();return}
    if(a.startsWith('viewTile')){
      const n=Number(a.slice(8)),here=s.people.filter(p=>p.pos===n).map(p=>p.name).join('、');
      show(n===0?'スタート':n===r.goal?'ゴール':n+'マス目',tileDetail(n)+(here?'<p>ここにいる人　'+here+'</p>':''));
      return;
    }
    if(a==='quick'){fast=!fast;save('journey.quick',fast);quickLabel();schedule();return}
    if(a==='viewParty'){setup();return}
    if(a==='viewPartyStart'&&dialog.open&&$('#trip-total')){
      const settings={count:+$('#trip-total').value,humans:+$('#trip-local').value,exact:!life&&$('#trip-exact').value==='1'};
      save(settingsKey,settings);newDeal();openGame();return;
    }
    if(active().cpu)return;
    if(a==='throw')advance('roll');
    else if(/^option[0-2]$/.test(a))advance(+a.slice(-1));
  }
  return {rules,act,newDeal,start(){mount();draw();schedule()}};
}
games.sugoroku=()=>islandGame(false);
games.life=()=>islandGame(true);
