"use strict";
// Each month contains four cards. Card IDs are month * 4 + variation.
const flowers='松 梅 桜 藤 菖蒲 牡丹 萩 芒 菊 紅葉 柳 桐'.split(' ');
const specials='鶴 鶯 幕 時鳥 八橋 蝶 猪 月 盃 鹿 雨 鳳凰'.split(' ');
const lights=[0,8,28,40,44], animals=[4,12,16,20,24,29,32,36,41];
const slips=[1,5,9,13,17,21,25,33,37,42],redPoems=[1,5,9],bluePoems=[21,33,37];
const month=c=>Math.floor(c/4);
const cat=c=>lights.includes(c)?'光':animals.includes(c)?'種':slips.includes(c)?'短':'かす';
const hanaName=c=>`${month(c)+1}月 ${flowers[month(c)]} ${c%4===0?specials[month(c)]:c===29?'雁':c===41?'燕':cat(c)}`;
const hanaArt=range(48).map(c=>{
  const m=month(c),ink='#1b2230',red='#d52f2d',green='#146555',gold='#f5bc3d',blue='#364790',paper='#fff6d9';
  const path=(d,f=ink,s='none',w=1)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
  const circle=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  function flower(x,y,r,k,color){
    return `<g transform="translate(${x} ${y}) scale(${r/10})">${range(k).map(j=>`<ellipse cy="-5.7" rx="${k>6?2.3:4.1}" ry="5.8" fill="${color}" stroke="${ink}" stroke-width=".7" transform="rotate(${360*j/k})"/>`).join('')}${circle(0,0,2.8,gold)}</g>`;
  }
  const mirror=x=>c%4===3?60-x:x;
  let art=path('M0 0H60V92H0Z',paper);
  if(m===7){
    if(c===28)art+=path('M0 0H60V92H0Z',red)+circle(33,26,17,paper);
    if(c===29)for(let i=0;i<3;i++)art+=path(`M${2+i*15} ${18+i*7}q6 -4 12 1q4 -9 11 -8l-11 15Z`);
    art+=path('M0 60Q25 38 60 42V92H0Z');
    for(let i=0;i<15;i++)art+=path(`M${i*5} 84q-6 -27 -20 -32`,'none',paper,.65);
  }else if(m===0){
    art+=circle(42,19,12,red);
    for(let j=0;j<4;j++)art+=path(`M${j%2?30:-6} ${86-13*j}q-4 -10 6 -11q2 -11 13 -6q15 -6 17 6q9 4 6 11Z`,green,ink,2);
  }else if(m===3||m===10){
    art+=path('M0 0H60V12L20 9 0 26Z',ink);
    for(let i=0;i<7;i++){
      const n=2+(i*3+Math.floor(c/2))%6;
      art+=path(`M${i*10} 0q-6 20 1 ${n*9}`,'none',green,2);
      for(let j=0;j<n;j++)art+=circle(i*10-3+j%2*3,11+j*7,m===3?4:2.3,m===3?blue:green);
    }
    art+=path('M0 66Q25 50 60 76V92H0Z',green);
  }else if(m===4||m===6||m===11){
    for(let j=0;j<10;j++)art+=path(`M${j*7} 92q-3 -36 ${j%2?-13:18} ${-40-(j*17+c*5)%39}q-9 34 0 78Z`,j%2?ink:green);
    for(let j=0;j<4;j++)art+=flower(mirror(8+j*16),26+(j*15+c*8)%35,[9,6,8,7][j],m===4?3:6,m===4?blue:m===6?red:'#9268ae');
  }else{
    art+=path('M-5 82Q32 65 59 3L63 21L31 55L65 48L58 54L24 63L0 91Z');
    for(let j=0;j<6;j++){
      const x=mirror([6,25,45,9,34,56][j]),y=16+(j*23+c*19)%59;
      art+=path(`M${x} ${y}q-8 -14 -16 -12q5 9 16 12m0 0q7 2 14 -12q-6 -1 -14 12`,green);
      art+=flower(x,y,m===5?13:10,m===8?12:m===9?7:5,m===2?'#ffa69e':m===8||m===9&&j%2?gold:red);
    }
  }
  if(slips.includes(c)){
    art+=`<g transform="rotate(-26 30 42)">${path('M19 7H41V80L30 69L19 80Z',bluePoems.includes(c)?blue:red,ink,1.5)}
    <text x="30" y="24" text-anchor="middle" font-size="14" font-weight="900" fill="white">${bluePoems.includes(c)?'青':redPoems.includes(c)?'赤':''}<tspan x="30" dy="16">短</tspan></text></g>`;
  }
  const bird=path('M5 47Q28 36 26 16L36 38Q47 22 56 27L37 52L12 59Z',paper,ink,2)+path('M8 46L34 43L16 52Z')+circle(29,16,4,red);
  if(c%4===0&&c!==28)art+=[
    bird, path('M2 53L16 40Q41 29 41 49L58 62L29 56Q18 65 12 53Z',green,ink,2)+circle(23,46,3,paper),
    path('M0 48Q30 61 60 48V92H0Z',red)+path('M0 51Q30 65 60 51M0 63Q30 77 60 63','none',paper,5),
    bird,path('M0 40H52V59H19V70H60','none','#aa643c',9),
    path('M29 46C-16 9 4 64 19 53C0 74 26 80 30 54C36 80 62 74 41 53C57 64 76 9 31 46Z',gold,ink,2),
    path('M4 56Q8 29 38 36L46 32L45 42L58 57L39 60L33 71L28 61H18L14 70Z','#62332b',ink,2)+circle(43,48,2,paper),'',
    path('M3 35H57Q54 55 35 56L44 66H16L25 56Q6 55 3 35Z',red,ink,2)+path('M9 40H51','none',paper,3),
    path('M43 38L36 11M40 30L55 11M50 18L43 9','none',ink,3)+path('M2 55Q6 43 27 48L37 29L55 38L42 43L33 63L37 81H30L26 64H15L6 78Z','#b55323',ink,2)+circle(42,36,2,ink),
    path('M14 77L23 39H36L48 78Z',blue)+circle(30,39,9,paper)+path('M4 34Q23 2 56 34Z',red,ink,2),
    path('M30 40L3 8L7 40L28 55L54 38L57 6Z',red,ink,2)+bird
  ][m];
  if(c===41)art+=bird;
  return svg(art,'0 0 60 92','hanaArt');
});
function hana(c,act='',css=''){
  const tag=act?'button':'span';
  return `<${tag} class="hana ${css}" title="${hanaName(c)}" aria-label="${hanaName(c)}" ${act?'data-act="'+act+'"':''}>${hanaArt[c]}<b>${month(c)+1}</b><i>${cat(c)}</i></${tag}>`;
}
function yaku(cards){
  const has=c=>cards.includes(c),n=a=>a.filter(has).length,y=[];
  const add=(name,v)=>y.push({name,v});
  const l=n(lights),a=n(animals),s=n(slips),k=cards.length-l-a-s+Number(has(32));
  if(l===5)add('五光',10);
  else if(l===4)add(has(40)?'雨四光':'四光',has(40)?7:8);
  else if(l===3&&!has(40))add('三光',5);
  if(has(32)&&has(8))add('花見で一杯',5);
  if(has(32)&&has(28))add('月見で一杯',5);
  if(n([20,24,36])===3)add('猪鹿蝶',5);
  if(n(redPoems)===3)add('赤短',5);
  if(n(bluePoems)===3)add('青短',5);
  if(a>=5)add('タネ',a-4);
  if(s>=5)add('短冊',s-4);
  if(k>=10)add('カス',k-9);
  return y;
}
const hanaPoints=a=>sum(yaku(a).map(y=>y.v));
games.koi=()=>{
  const scores=[0,0];
  let stock,field,h,won,turn,phase,msg,pending,fromDeck,round=0,previous,last='',calls,lead=0;
  const match=c=>field.filter(x=>month(x)===month(c));
  function draw(){
    const choosing=phase==='choose',selectable=!turn&&phase==='play',opts=choosing?match(pending):[];
    const piles=won.map((a,i)=>btn('view'+i,players[i]+' の取り札 '+a.length+'枚　'+hanaPoints(a)+'文',true,'pile'));
    function counts(i){
      const a=won[i];
      return '<div class="hncount">'+['光','種','短','かす'].map(k=>{
        const n=a.filter(c=>cat(c)===k).length+Number(k==='かす'&&a.includes(32));
        return `<span>${k} <b>${n}</b></span>`;
      }).join('')+'</div>';
    }
    render(seats([scores[0]+'文',round+' / 3',scores[1]+'文'],-1,['あなた','局','ソラ'])+
      `<div class="koband">${piles[1]}${counts(1)}<span>手札 ${h[1].length}枚 ／ 山 ${stock.length}</span></div>
      <div class="hanaRow fieldRow">${field.map(c=>hana(c,opts.includes(c)?'f'+c:'',opts.includes(c)?'lit':choosing?'dim':'')).join('')||'場札なし'}</div>`+
      line(msg)+`<div class="lastcard">${last||'合う札がなければ場に出します'}</div><div class="koband">${piles[0]}${counts(0)}</div>`+
      `<div class="hanaRow">${h[0].map(c=>hana(c,selectable?'h'+c:'',selectable&&match(c).length?'lit':'')).join('')}</div>`+
      (phase==='choice'?ops(mainBtn('stop',`上がり ${hanaPoints(won[0])*(calls?2:1)}文`),btn('koi','こいこい')):
        phase==='next'?ops(mainBtn('next','次の局へ')):''));
  }
  function newRound(){
    do{stock=shuffle(range(48));h=deal(2,8,stock);field=stock.splice(0,8)}while(field.some(c=>match(c).length===4));
    won=[[],[]];previous=[0,0];calls=0;turn=lead;last='';round++;startTurn();
  }
  function worth(c){return lights.includes(c)?6:c===32?8:animals.includes(c)?4:slips.includes(c)?3:1}
  function startTurn(){
    phase='play';msg=turn?'ソラの番です':'手札を選びます。金枠は場に同じ月の札があります';draw();
    if(turn)later(()=>{
      const score=c=>match(c).length?worth(c)+Math.max(...match(c).map(worth)):-worth(c);
      put(h[1].sort((a,b)=>score(b)-score(a))[0],false);
    },740);
  }
  function put(c,deckCard){
    pending=c;fromDeck=deckCard;last=(fromDeck?'山から ':'手から ')+hanaName(pending);
    if(!deckCard)take(h[turn],c);
    const same=match(c);
    if(same.length===2&&!turn){
      phase='choose';msg=`${deckCard?'山':'手札'}の ${hanaName(c)} と合わせる場札を選びます`;draw();return;
    }
    resolve(same.length===2?[same.sort((a,b)=>worth(b)-worth(a))[0]]:same);
  }
  function resolve(pair){
    phase='wait';
    if(pair.length){won[turn].push(pending,...pair);pair.forEach(c=>take(field,c))}
    else field.push(pending);
    last=(fromDeck?'山から ':'手から ')+hanaName(pending);
    msg=players[turn]+(pair.length?' が '+[pending,...pair].map(hanaName).join('・')+' を獲得':' が '+hanaName(pending)+' を場に出しました');draw();
    if(!fromDeck)later(()=>put(stock.pop(),true),570);
    else later(check,670);
  }
  function end(winner){
    phase='next';
    if(winner===-1){msg='流局。どちらも得点なし';lead=1-lead}
    else{
      const result=hanaPoints(won[winner])*(calls?2:1);
      scores[winner]+=result;lead=winner;
      msg=players[winner]+' が '+yaku(won[winner]).map(y=>y.name).join('・')+(calls?'（倍付け）':'')+' で '+result+'文';
    }
    draw();
    if(round===3)finish(scores[0]===scores[1]?'引き分け':players[+(scores[1]>scores[0])]+' の勝ち',msg+'<br>合計 '+scores.join(' 対 ')+' 文',scores[0]>scores[1],scores[0]);
  }
  function proceed(){
    if(!h[1-turn].length){end(-1);return}
    turn=1-turn;startTurn();
  }
  function check(){
    const p=hanaPoints(won[turn]);
    if(p>previous[turn]){
      previous[turn]=p;
      if(!h[turn].length||turn&&(p>=5||calls||h[1].length<=3)){end(turn);return}
      if(!turn){
        phase='choice';msg=yaku(won[0]).map(y=>y.name+' '+y.v+'文').join(' ／ ')+'　続けますか？';draw();return;
      }
      calls++;msg='ソラ「こいこい！」　上がりは2倍';draw();later(proceed,1150);return;
    }
    proceed();
  }
  return {start:newRound,act(s){
    if(s.startsWith('view')){
      const i=+s.at(-1);
      show(players[i]+' の取り札',`<div class="hanaRow">${won[i].map(c=>hana(c)).join('')||'まだありません'}</div><p>${yaku(won[i]).map(y=>y.name+' '+y.v+'文').join(' ／ ')}</p>`);return;
    }
    if(s==='next'&&phase==='next')newRound();
    else if(!turn&&phase==='play'&&s[0]==='h')put(+s.slice(1),false);
    else if(phase==='choose'&&s[0]==='f')resolve([+s.slice(1)]);
    else if(phase==='choice'){
      if(s==='stop')end(0);else{calls++;proceed()}
    }
  },rules:`<p>全3局の合計を競います。左上の数字が同じ月の札を合わせます。手札1枚、続いて山から1枚を出し、合えば獲得。場に2枚なら片方を選び、3枚なら全部取ります。合わない札は場に残ります。</p>
  <p>役ができるか点が増えたら、上がるか「こいこい」で続けます。続けると先に上がった側の得点が2倍（重複なし）。手札が尽きると流局、最終手で役が増えたら自動で上がります。取り札はボタンで確認できます。</p>
  <p>光札3・4・5枚で3・8・10文。雨入りは三光なし、雨四光7文。猪鹿蝶、赤短、青短、桜の幕＋盃、月＋盃は各5文。タネ5枚、短冊5枚、かす10枚から各1文、以降1枚につき1文。菊の盃はタネとかすに数えます。</p>
  ${[['光',lights],['猪鹿蝶',[24,36,20]],['赤短',redPoems],['青短',bluePoems],['盃',[32]]].map(([k,a])=>k+'<div class="hanaRow">'+a.map(c=>hana(c)).join('')+'</div>').join('')}`};
};
