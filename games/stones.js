"use strict";

const axes=[[1,0],[0,1],[1,1],[1,-1]];
const directions8=axes.concat(axes.map(([x,y])=>[-x,-y]));
function stepStone(p,dx,dy,size){
  const x=p%size+dx,y=Math.floor(p/size)+dy;
  return x<0||x>=size||y<0||y>=size?-1:y*size+x;
}

function reversiMoves(board,side){
  const list=[];
  for(let p=0;p<64;p++){
    if(board[p])continue;
    const flips=[];
    for(const [dx,dy] of directions8){
      let q=stepStone(p,dx,dy,8);
      if(board[q]!==-side)continue;
      const before=flips.length;
      do{flips.push(q);q=stepStone(q,dx,dy,8)}while(board[q]===-side);
      if(board[q]!==side)flips.length=before;
    }
    if(flips.length)list.push({p,flips});
  }
  return list;
}
function afterFlip(board,move,side){
  const b=board.slice();
  b[move.p]=side;for(const x of move.flips)b[x]=side;
  return b;
}
const stoneWeights=range(64).map(i=>{
  const x=Math.min(i%8,7-i%8),y=Math.min(Math.floor(i/8),7-Math.floor(i/8));
  if(x===0||y===0)return [100,-25,12,6][x+y];
  if(x===1&&y===1)return -40;
  return x===1||y===1?-4:3;
});
function reversiEval(b,side,depth,alpha,beta){
  const moves=reversiMoves(b,side);
  if(!moves.length){
    if(!reversiMoves(b,-side).length)return side*sum(b)*1000;
    return -reversiEval(b,-side,depth,-beta,-alpha);
  }
  if(depth<=0){
    const position=sum(b.map((v,i)=>v*stoneWeights[i]));
    return side*(position+sum(b)*(b.includes(0)&&b.filter(v=>!v).length>14?0:4))
      +7*(moves.length-reversiMoves(b,-side).length);
  }
  let best=-Infinity;
  for(const move of moves.sort((a,b)=>stoneWeights[b.p]-stoneWeights[a.p])){
    best=Math.max(best,-reversiEval(afterFlip(b,move,side),-side,depth-1,-beta,-alpha));
    alpha=Math.max(best,alpha);if(alpha>=beta)break;
  }
  return best;
}
function bestReversi(b,side,moves,hard){
  if(!hard)return moves.slice().sort((a,b)=>b.flips.length-a.flips.length)[0];
  const depth=b.filter(v=>!v).length<=6?6:2;
  let best=-Infinity,chosen;
  for(const m of moves){
    const score=-reversiEval(afterFlip(b,m,side),-side,depth,-Infinity,-best);
    if(score>best){best=score;chosen=m}
  }
  return chosen;
}
function fiveLine(b,p){
  if(!b[p])return [];
  for(const [dx,dy] of axes){
    const row=[p];
    for(const d of [-1,1]){
      let q=stepStone(p,d*dx,d*dy,15);
      while(q>=0&&b[q]===b[p]){row.push(q);q=stepStone(q,d*dx,d*dy,15)}
    }
    if(row.length>=5)return row;
  }
  return [];
}
// Score each five-intersection window through a possible stone. Distinct
// winning endpoints are counted separately, including broken fours.
function fivePower(b,p,side){
  let total=0,threes=0;
  const ends=new Set();
  for(const [dx,dy] of axes){
    let weight=0,openThree=false;
    const line=[];
    for(let n=-4;n<=4;n++){
      const q=stepStone(p,n*dx,n*dy,15);
      line.push(q);
    }
    for(let i=0;i<=4;i++){
      let count=0,gap,blocked=false;
      for(let j=i;j<i+5;j++){
        const q=line[j];
        if(q===-1||b[q]===-side){blocked=true;break}
        if(q===p||b[q]===side)count++;else gap=q;
      }
      if(blocked)continue;
      if(count===5)return 1e7;
      if(count===4)ends.add(gap);
      if(count===3&&line[i]!==p&&line[i+4]!==p&&!b[line[i]]&&!b[line[i+4]])openThree=true;
      weight=Math.max(weight,[0,1,10,130,1100][count]);
    }
    if(openThree){threes++;total+=500}
    total+=weight;
  }
  return total+(ends.size>1?200000:ends.size?9000:0)+(threes>1?6000:0);
}
function bestFive(board,side,hard){
  const options=new Set();
  board.forEach((v,p)=>{
    if(!v)return;
    for(const [dx,dy] of directions8)for(const d of [1,2]){
      const q=stepStone(p,d*dx,d*dy,15);
      if(q>=0&&!board[q])options.add(q);
    }
  });
  if(!options.size)return 112;
  let best=-Infinity,chosen;
  for(const p of options){
    const self=fivePower(board,p,side),other=fivePower(board,p,-side);
    if(self>=1e7)return p;
    const score=other>=1e7?5e6:hard?Math.max(self,other*.96)+Math.min(self,other)*.27
      +Math.random()*2:self*.65+other*.35+Math.random()*350;
    if(score>best){best=score;chosen=p}
  }
  return chosen;
}

function stones(reversi){
  const n=reversi?8:15,history=[],label=p=>'ABCDEFGHIJKLMNO'[p%n]+(Math.floor(p/n)+1);
  const modeKey=(reversi?'reversi':'gomoku')+'.level';
  let b=Array(n*n).fill(0),turn=1,last=-1,line5=[],marks=[],hard=read(modeKey,true);
  let message=reversi?'あなたは黒。点のあるマスに置けます':'あなたは黒。交点を選んで5つ並べます';
  if(reversi){b[27]=b[36]=-1;b[28]=b[35]=1}
  function draw(){
    const legal=reversi&&turn===1?reversiMoves(b,turn).map(m=>m.p):[];
    const square=(v,p)=>{
      const x=p%n,y=Math.floor(p/n);
      const ok=turn===1&&!v&&(!reversi||legal.includes(p));
      const star=!reversi&&[3,7,11].includes(x)&&[3,7,11].includes(y)&&((x===7)===(y===7));
      const classes=['pt',x===0?'west':'',y===0?'north':'',x===n-1?'east':'',y===n-1?'south':'',
        star?'star':'',p===last?'latest':'',line5.includes(p)?'won':'',marks.includes(p)?'turnover':''].join(' ');
      const cell=v?`<i class="stone ${v>0?'black':'white'}"></i>`:'';
      return `<button data-act="put${p}" aria-label="${label(p)} ${v===1?'黒':v===-1?'白':'空き'}" class="${classes}" ${ok?'':'disabled'}>${cell}</button>`;
    };
    render(seats([1,-1].map(t=>b.filter(v=>v===t).length+' 石'),turn?+(turn<0):-1,['● あなた','○ ソラ'])+
      `<div class="stones-grid" style="--side:${n}">${b.map(square).join('')}</div>`+
      line(message)+ops(btn('undo','↶ 待った',history.length>0&&turn===1),
        btn('easy','やさしい',turn===1,!hard?'picked':''),btn('hard','じっくり',turn===1,hard?'picked':'')));
  }
  function play(p){
    if(b[p]!==0)return;
    if(reversi){
      const move=reversiMoves(b,turn).find(m=>m.p===p);if(!move)return;
      b=afterFlip(b,move,turn);marks=move.flips;
    }else{
      b[p]=turn;line5=fiveLine(b,p);
    }
    last=p;beep(turn===1?400:300,.085,'triangle');
    let next=-turn,pass=false;
    if(reversi&&!reversiMoves(b,next).length){next=turn;pass=true}
    if(line5.length||!b.includes(0)||reversi&&pass&&!reversiMoves(b,turn).length){
      const winner=reversi?Math.sign(sum(b)):line5.length?turn:0;
      turn=0;message=line5.length?'金色の石がつながりました':reversi?'両者とも置ける場所がありません':'盤が埋まりました';draw();
      const count=b.filter(v=>v===1).length;
      finish(winner===0?'引き分け':players[+(winner<0)]+' の勝ち',reversi?`黒 ${count} 石　白 ${count-sum(b)} 石`:`${b.filter(Boolean).length} 手　最終手 ${label(last)}`,winner===1);return;
    }
    message=players[+(turn<0)]+' が '+label(p)+' へ'+(reversi?'　'+marks.length+'枚返し':'')+
      (pass?'　'+players[+(turn>0)]+' はパス':'')+(next===1?'　あなたの番':'　ソラの番');
    turn=next;draw();
    if(turn<0)later(()=>{
      const pos=reversi?bestReversi(b,-1,reversiMoves(b,-1),hard).p:bestFive(b,-1,hard);
      play(pos);
    },pass?850:440);
  }
  return {start:draw,act(s){
    if(turn!==1)return;
    if(s==='easy'||s==='hard'){hard=s==='hard';save(modeKey,hard);draw();return}
    if(s==='undo'&&history.length){
      ({b,last,message}=history.pop());marks=[];draw();return;
    }
    if(!s.startsWith('put'))return;
    const p=+s.slice(3);if(b[p]!==0||reversi&&!reversiMoves(b,turn).some(m=>m.p===p))return;
    history.push({b:b.slice(),last,message});play(p);
  },rules:(reversi?
    '<p>あなたは黒で先手。縦、横、斜めに白い石を挟める場所だけに打てます。挟んだ白石は全て黒に変わります。点があるマスに置いてください。</p><p>置けない時は自動でパス。両者が置けなくなると、石の多い側の勝ちです。</p>':
    '<p>あなたは黒で先手です。15×15の交点に交互に置き、縦、横、斜めに自分の石を5個以上並べると勝ちです。禁じ手なしで、6個以上も勝ちになります。</p>')+
    '<p>赤い印が直前の石です。「待った」で自分が置く前に戻せます。手番中に相手の強さを変更できます。</p>'};
}
games.reversi=()=>stones(true);
games.gomoku=()=>stones(false);
