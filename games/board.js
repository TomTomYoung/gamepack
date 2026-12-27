"use strict";
const diceRoles=['ワン','ツー','スリー','フォー','ファイブ','シックス','チョイス','フォーダイス','フルハウス','小ストレート','大ストレート','ヨット'];
function diceScores(dice){
  const count=range(6).map(i=>dice.filter(d=>d===i+1).length),total=sum(dice);
  const seq=count.map(n=>n?'1':'0').join('');
  return [...count.map((n,i)=>n*(i+1)),total,Math.max(...count)>=4?total:0,
    count.includes(2)&&count.includes(3)?total:0,seq.includes('1111')?15:0,seq.includes('11111')?30:0,count.includes(5)?50:0];
}
function dieFace(n){
  const pips=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n];
  return svg(pips.map(i=>`<circle cx="${13+i%3*17}" cy="${13+Math.floor(i/3)*17}" r="${n===1?8:5}" fill="${n===1?'#ee3f39':'#172e40'}"/>`).join(''),'0 0 60 60');
}
games.yacht=()=>{
  const sheet=[range(12).map(()=>null),range(12).map(()=>null)];
  const total=a=>sum(a)+(sum(a.slice(0,6))>=63?35:0);
  let dice=[1,1,1,1,1],locked=new Set(),roll=0,round=1,msg='まずは5個のサイコロを振ります',prev=-1;
  function draw(){
    const scores=diceScores(dice);
    const row=i=>`<button class="scoreline ${i===prev?'prev':''}" data-act="row${i}" ${roll&&sheet[0][i]===null?'':'disabled'}>
      <span>${diceRoles[i]}</span><b>${sheet[0][i]??(roll?'＋'+scores[i]:'―')}</b><small>${sheet[1][i]??'―'}</small></button>`;
    render(seats([total(sheet[0])+' 点',round+' / 12',total(sheet[1])+' 点'],-1,['あなた','ラウンド','ソラ'])+
      `<div class="tray ${roll?'':'waiting'}">${dice.map((v,i)=>`<button aria-label="${i+1}個目 ${v}" data-act="d${i}" aria-pressed="${locked.has(i)}" ${!roll||roll===3?'disabled':''}>${dieFace(v)}<small>${locked.has(i)?'キープ':'　'}</small></button>`).join('')}</div>`+
      ops(mainBtn('roll',roll===0?'振る':roll<3?`振り直す　残り${3-roll}回`:'下の役を選択',roll<3&&locked.size<5))+line(msg)+
      `<div class="scorecards">${[0,6].map(k=>`<div><div class="scoreline"><span>役</span><b>自分</b><small>ソラ</small></div>${range(6).map(j=>row(k+j)).join('')}</div>`).join('')}</div>
      <div class="bonus">ワン〜シックスの合計が63点以上で ＋35　${sheet.map((a,i)=>players[i]+' '+sum(a.slice(0,6))).join(' ／ ')}</div>`);
  }
  function cpu(){
    let a=range(5).map(()=>rand(6)+1);
    for(let i=0;i<2;i++){
      const candidates=range(6).map(n=>n+1).sort((x,y)=>a.filter(z=>z===y).length-a.filter(z=>z===x).length||y-x);
      const uniq=[...new Set(a)];
      if(diceScores(a)[10]&&sheet[1][10]===null)break;
      if(uniq.length>=4&&sheet[1][10]===null)a=uniq.concat(range(5-uniq.length).map(()=>rand(6)+1));
      else a=a.map(d=>d===candidates[0]?d:rand(6)+1);
    }
    const v=diceScores(a),value=i=>v[i]-(i<6?(i+1)*2:i===6?19:i===11?7:4);
    const j=range(12).filter(i=>sheet[1][i]===null).sort((i,j)=>value(j)-value(i))[0];
    sheet[1][j]=v[j];prev=j;
    return 'ソラ '+a.join(' ')+' → '+diceRoles[j]+' '+v[j]+'点';
  }
  function act(s){
    if(s==='roll'&&roll<3){
      dice=dice.map((v,i)=>locked.has(i)?v:rand(6)+1);roll++;
      msg=roll<3?'残すサイコロを押して振り直すか、役を選びます':'記入する役を選びます。0点でも記入できます';
      beep(160,.18,'triangle');
      draw();
      if(typeof document!=='undefined'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        document.querySelectorAll('.tray [aria-pressed="false"] svg').forEach(el=>el.animate(
          [{transform:'translateY(-7px) rotate(-16deg)'},{transform:'rotate(12deg)'},{transform:'none'}],{duration:210}));
      }
      return;
    }else if(s[0]==='d'){
      const i=+s.slice(1);if(locked.has(i))locked.delete(i);else locked.add(i);
      msg=locked.size===5?'役を選ぶか、キープを解除してください':'キープ中の目は変わりません';
    }else if(s.startsWith('row')&&roll){
      const i=+s.slice(3);if(sheet[0][i]!==null)return;
      sheet[0][i]=diceScores(dice)[i];msg=diceRoles[i]+'で'+sheet[0][i]+'点。'+cpu();
      locked.clear();roll=0;
      if(round===12){
        draw();const [a,b]=sheet.map(total);
        finish(a===b?'引き分け':players[+(a<b)]+' の勝ち',`あなた ${a} 点　ソラ ${b} 点`,a>b,a);return;
      }
      round++;
    }
    draw();
  }
  return {start:draw,act,rules:'<p>1ラウンド3投まで。サイコロに触れてキープを切り替え、表の役を選んで得点を確定します。各役は一度だけ。全12ラウンドの合計を競います。</p><p>ワン〜シックスは指定の目だけの合計。6役で63点以上なら35点加算。チョイスは全ての合計。フォーダイスは同じ目4個以上、フルハウスは3個と2個で、いずれも全ての合計。</p><p>4連番は小ストレート15点、5連番は大ストレート30点。同じ目5個のヨットは50点です。</p>'};
};
const dirs=[-9,9,-1,1];
function neighborCell(pos,step){
  const to=pos+step;
  if(to<0||to>=81||Math.abs(step)===1&&Math.floor(pos/9)!==Math.floor(to/9))return -1;
  return to;
}
function slides(board,from){
  const a=[];
  for(const d of dirs)for(let p=neighborCell(from,d);p>=0&&!board[p];p=neighborCell(p,d))a.push(p);
  return a;
}
function movePiece(board,from,to){
  const b=board.slice(),side=b[from],hits=new Set();
  b[from]=0;b[to]=side;
  for(const d of dirs){
    const row=[];let p=neighborCell(to,d);
    while(p!==-1&&b[p]===-side){row.push(p);p=neighborCell(p,d)}
    if(b[p]===side)row.forEach(x=>hits.add(x));
  }
  // Detect sealed enemy groups on the edge before removing any captures.
  for(const d of dirs){
    const p=neighborCell(to,d);
    if(b[p]!==-side)continue;
    const group=new Set([p]);let open=false;
    outer:for(const q of group)for(const delta of dirs){
      const r=neighborCell(q,delta);
      if(b[r]===0){open=true;break outer}
      if(b[r]===-side)group.add(r);
    }
    if(!open)group.forEach(q=>hits.add(q));
  }
  hits.forEach(q=>b[q]=0);return {b,hits:[...hits],from,to};
}
function shogiMoves(b,side){
  const a=[];
  b.forEach((p,i)=>{if(p===side)for(const j of slides(b,i))a.push(movePiece(b,i,j))});return a;
}
games.hasami=()=>{
  let b=range(81).map(i=>i<9?-1:i>71?1:0),turn=1,select=-1,last=null,msg='手前の「歩」を選びます';
  const seen=new Map(),captured=s=>9-b.filter(p=>p===-s).length;
  const label=i=>(9-i%9)+'筋'+(Math.floor(i/9)+1)+'段';
  function draw(){
    const choices=select<0?[]:slides(b,select);
    render(seats([captured(1)+'枚 取得',captured(-1)+'枚 取得'],turn===1?0:1,['あなた・歩','ソラ・と'])+line(msg)+
      `<div class="wood">${b.map((p,i)=>`<button data-act="b${i}" aria-label="${label(i)} ${p===1?'歩':p?'と':'空き'}" class="cell ${select===i?'selected':''} ${choices.includes(i)?'move':''} ${last?.to===i?'arrived':''} ${last?.hits.includes(i)?'captured':''}" ${turn===1&&(p===1||choices.includes(i))?'':'disabled'}>${p?`<span class="piece ${p<0?'enemy':''}">${p===1?'歩':'と'}</span>`:''}</button>`).join('')}</div><p>縦横に動いて挟む　先に5枚取ると勝ち</p>`);
  }
  function run(m){
    last=m;b=m.b;select=-1;
    msg=players[+(turn<0)]+' が '+label(m.to)+' へ'+(m.hits.length?'　'+m.hits.length+'枚取り！':'');
    if(m.hits.length)beep(220,.15,'triangle');
    turn=-turn;draw();
    const key=turn+'|'+b.join('');seen.set(key,(seen.get(key)||0)+1);
    if(captured(-turn)>=5||!shogiMoves(b,turn).length){
      finish(players[+(turn>0)]+' の勝ち',`取得枚数　${captured(1)} 対 ${captured(-1)}`,turn<0);return;
    }
    if(seen.get(key)===3){finish('千日手','同じ手番で同じ局面が3回現れ、引き分けです。',false);return}
    if(turn<0)later(cpu,500);
  }
  function cpu(){
    let best=-Infinity,chosen;
    for(const m of shogiMoves(b,-1)){
      const threat=Math.max(0,...shogiMoves(m.b,1).map(x=>x.hits.length));
      const score=(captured(-1)+m.hits.length>=5?10000:0)+m.hits.length*105-threat*95
        -(captured(1)+threat>=5?1000:0)+Math.min(6,Math.floor(m.to/9))+Math.random()*5
        -(seen.get('1|'+m.b.join(''))||0)*10;
      if(score>best){chosen=m;best=score}
    }
    run(chosen);
  }
  return {start:draw,act(s){
    const i=+s.slice(1);if(turn<0)return;
    if(b[i]===1){select=i===select?-1:i;msg=select<0?'歩を選びます':'点のあるマスへ動かせます';draw()}
    else if(select>=0&&slides(b,select).includes(i))run(movePiece(b,select,i));
  },rules:'<p>あなたは下側の「歩」。動かす駒と行き先を順に選びます。縦横に何マスでも進めますが、駒は飛び越せません。</p><p>動かした駒と味方の駒で相手を縦か横に挟むと、その列をまとめて取れます。隅や端で逃げ道を完全にふさいでも取れます。</p><p>5枚先取、または相手に合法手がなければ勝ち。同じ手番の同一局面3回で引き分けです。</p>'};
};
