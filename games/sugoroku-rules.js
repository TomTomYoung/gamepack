"use strict";

// A saved game contains only data. The view and the CPU use the same transitions.
const sugorokuRules=(()=>{
  const goal=29, jobs=['パン職人','写真家','鉄道員'];
  const race={
    2:['追い風',3],4:['砂に足を取られた',-2],6:['もう一投','again'],
    8:['近道を発見',4],9:['木陰で昼寝','rest'],11:['潮の分かれ道','fork'],
    13:['流された',-3],15:['イルカの背に乗った',3],16:['もう一投','again'],
    18:['お弁当休憩','rest'],20:['潮の分かれ道','fork'],22:['向かい風',-3],
    24:['滑り台',3],25:['もう一投','again'],27:['忘れ物',-3]
  };
  const gates={7:'住まい',14:'暮らし',21:'夢'};
  const tiles=['出発','技','縁','臨','？','技','支','住まい','縁','臨','？','技','支','縁','暮らし',
    '技','？','臨','支','縁','？','夢','臨','技','縁','？','支','臨','縁','ゴール'];
  // Effects use [cash in 10,000 yen, skill, memories]. A choice can also change the next chapter.
  const events={
    技:[['師匠の特訓',0,3,0],['朝の読書会',0,2,1],['新しい道具を試す',0,2,0],['資格試験に合格',10,2,0]],
    縁:[['旧友と花見',0,0,2],['川辺で大きな魚を釣った',0,0,3],['商店街で夏祭り',0,0,2],['仲間と天体観測',0,1,2]],
    臨:[['発明が売れた',60,0,0],['仕事ぶりが評判に',40,1,0],['フリマが大盛況',50,0,1],['雑誌の取材を受けた',30,0,1]],
    支:[['雨漏りを修理',-30,1,0],['自転車を買い替え',-20,0,1],['冷蔵庫が故障',-30,0,0],['お祝いの贈り物',-20,0,1]]
  };
  const dilemmas=[
    ['日曜の過ごし方',['朝市に出店',50,0,0],['海辺でキャンプ',-10,0,3]],
    ['得意なことを生かすなら',['教室で教える',30,1,0],['新しい技を習う',-10,3,0]],
    ['遠くの町からお誘い',['出張で稼ぐ',60,0,0],['旧友を訪ねる',-10,1,2]],
    ['商店街の空き店舗',['週末だけ店長に',40,1,0],['みんなの広場に',0,0,3]],
    ['突然の連休',['作品を仕上げる',20,2,0],['温泉に出かける',-20,0,4]],
    ['旅先で見つけた工房',['一日弟子入り',0,2,1],['お土産を仕入れる',50,0,0]]
  ];
  const careers=[
    ['パン職人',0,2,0],['写真家',0,0,2],['鉄道員',40,0,0]
  ];
  const housing=[['海辺の家を買う',-120,0,1],['街中で賃貸暮らし',-20,1,1],['友人と家をシェア',-40,0,3]];
  const lives=[['結婚して二人で暮らす',-40,0,4],['保護犬を迎える',-20,1,2],['自分の工房を開く',-50,4,0]];
  const dreams=[
    ['二人でかなえる夢',['家族で世界を一周',-80,0,6],['二人でカフェを開く',-20,3,2],['庭で小さな結婚記念日',0,0,3]],
    ['相棒と過ごす休日',['犬と楽しむ運動会',0,1,2],['保護犬の里親会を主催',-40,1,4],['愛犬の写真集を出版',50,0,1]],
    ['工房のこれから',['町の子どもに教える',0,2,2],['初の個展を開く',-40,0,5],['大口の注文を受ける',80,0,0]]
  ];
  const money=m=>m+'万円';
  function effect([,cash,skill,mem]){
    return [[cash,'万円'],[skill,'技'],[mem,'思い出']].filter(([n])=>n)
      .map(([n,k])=>k==='万円'?(n>0?'＋':'−')+money(Math.abs(n)):k+'＋'+n).join('　');
  }
  const payday=(p,job=p.job)=>[30,75,95][job]+[10,5,0][job]*p.skill;
  const value=p=>p.cash+p.property;
  const arrival=p=>p.place?[9,6,3,0][p.place-1]:0;
  const points=p=>Math.floor(value(p)/10)+2*p.skill+3*p.mem+arrival(p);
  const roll=rng=>Math.floor(rng()*6)+1;
  function say(s,line){
    s.note=line;
    s.log.unshift({who:s.turn,line});
    s.log.length=Math.min(s.log.length,60);
  }
  function ask(s,kind,title,options){
    s.choice={kind,title,options};
    s.phase='choice';
  }
  function ready(s){
    const p=s.people[s.turn];
    s.dice=0;
    if(s.life&&p.job===null)ask(s,'job','どの仕事でスタートする？',careers);
    else s.phase=p.skip?'rest':'roll';
  }
  function start(life,{count=3,humans=1,exact=false}={}){
    const people=Array.from({length:count},(_,i)=>({
      name:i<humans?(humans===1?'あなた':'プレイヤー'+(i+1)):['','ソラ','レン','ハナ'][i],
      cpu:i>=humans,pos:0,skip:false,turns:0,cash:100,skill:0,mem:0,job:null,home:null,
      lifeStyle:null,property:0,place:0
    }));
    const s={life,people,turn:0,exact:!life&&exact,dice:0,log:[],note:'',choice:null,finished:0};
    ready(s);
    return s;
  }
  function bonus(s,p,[label,cash,skill,mem]){
    p.cash+=cash;p.skill+=skill;p.mem+=mem;
    say(s,label+'　'+effect([label,cash,skill,mem]));
  }
  function lifeStop(s,p,rng){
    if(gates[p.pos]||p.pos===goal){
      const pay=payday(p);
      p.cash+=pay;
      say(s,'給料 ＋'+money(pay));
      if(p.pos===7)ask(s,'home','どこに住もう？',housing);
      if(p.pos===14)ask(s,'lifeStyle','これからの暮らしは？',lives);
      if(p.pos===21){
        const [title,...opts]=dreams[p.lifeStyle];
        ask(s,'dream',title,opts);
      }
      if(p.pos===goal){
        p.place=++s.finished;
        say(s,p.place+'着！ 給料 ＋'+money(pay)+'　到着 ＋'+arrival(p)+'点');
        s.phase=s.finished===s.people.length?'over':'pass';
      }
      return;
    }
    const pool=events[tiles[p.pos]];
    if(pool){
      const event=pool[Math.floor(rng()*pool.length)];
      bonus(s,p,event);
      s.phase='pass';
    }else{
      const [title,...choices]=dilemmas[Math.floor(rng()*dilemmas.length)];
      ask(s,'event',title,choices);
    }
  }
  function travel(s,n,extra){
    s.phase='move';
    s.left=Math.abs(n);
    s.dir=Math.sign(n);
    s.extra=extra;
  }
  function raceStop(s,p){
    if(p.pos===goal){
      p.place=1;
      say(s,'宝箱に一番乗り！');
      s.phase='over';return;
    }
    const [name,action]=race[p.pos]||[];
    if(s.extra||!action){
      if(!s.extra)say(s,s.dice+'が出た！　'+p.pos+'マス目に到着');
      s.phase='pass';return;
    }
    if(typeof action==='number'){
      say(s,name+'！ '+Math.abs(action)+'マス'+(action>0?'進む':'戻る'));
      travel(s,action,true);
    }else if(action==='fork'){
      ask(s,'fork','潮の分かれ道、どちらを行く？',[
        ['浜を歩く','確実に 2マス進む'],['波に乗る','半々で 5マス進むか 2マス戻る']
      ]);
    }else{
      p.skip=action==='rest';
      say(s,name+'！ '+(p.skip?'次の番はお休み':'続けて振れる'));
      s.phase=p.skip?'pass':'again';
    }
  }
  function choose(s,p,i,rng){
    const {kind,options}=s.choice,selected=options[i];
    s.choice=null;
    if(kind==='fork'){
      const n=i===0?2:rng()<.5?5:-2;
      say(s,selected[0]+'！ '+Math.abs(n)+'マス'+(n>0?'進む':'戻る'));
      travel(s,n,true);return;
    }
    if(kind!=='event'&&kind!=='dream')p[kind]=i;
    if(kind==='home'&&i===0)p.property=150;
    bonus(s,p,selected);
    s.phase=kind==='job'?'roll':'pass';
  }
  // Each tick is one observable step, so leaving the board mid-roll is safe.
  function step(s,action='tick',rng=Math.random){
    const p=s.people[s.turn];
    if(s.phase==='roll'&&action==='roll'){
      p.turns++;
      s.dice=roll(rng);
      travel(s,s.dice,false);
    }else if(s.phase==='choice'&&Number.isInteger(action)&&s.choice.options[action]){
      choose(s,p,action,rng);
    }else if(action==='tick'){
      switch(s.phase){
        case 'move':
          p.pos+=s.dir;
          if(p.pos===goal&&s.exact&&s.left>1)s.dir=-1;
          else if(p.pos===goal||s.life&&gates[p.pos])s.left=1;
          if(!--s.left)s.phase='land';
          break;
        case 'land':
          if(s.life)lifeStop(s,p,rng);else raceStop(s,p);
          break;
        case 'rest':
          p.skip=false;say(s,'ひと休み。この番はお休み');s.phase='pass';break;
        case 'pass':
          do{s.turn=(s.turn+1)%s.people.length}while(s.people[s.turn].place);
          ready(s);break;
        case 'again':ready(s);break;
        default:return false;
      }
    }else return false;
    return true;
  }
  function auto(s,rng=Math.random){
    if(s.phase==='roll')return 'roll';
    if(s.phase!=='choice')return 'tick';
    const p=s.people[s.turn],{kind,options}=s.choice;
    if(kind==='fork')return p.pos<Math.max(...s.people.map(x=>x.pos))-2||rng()<.26?1:0;
    if(kind==='job')return Math.floor(rng()*options.length);
    const remaining=[7,14,21,goal].filter(n=>n>p.pos).length;
    const values=options.map(([,cash,skill,mem],i)=>
      (cash+(kind==='home'&&i===0?150:0))/10+skill*(2+remaining*[1,.5,0][p.job])+mem*3+rng()*4);
    return values.indexOf(Math.max(...values));
  }
  function rank(s){
    const score=s.life?points:p=>p.pos;
    return s.people.map((p,i)=>({i,p,score:score(p)})).sort((a,b)=>b.score-a.score||a.p.place-b.p.place);
  }
  return {start,step,auto,rank,goal,race,gates,tiles,jobs,points,arrival,payday,effect,money};
})();
