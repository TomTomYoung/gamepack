"use strict";

// Replayable deals use a private PRNG. The ordinary shuffle still uses Math.random.
function patienceSeeded(kind,level,seed){
  const a=kind==='spider'?range(104).map(i=>i%(13*level)):range(52);
  for(let i=a.length-1;i>0;--i){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor(seed*(i+1)/4294967296);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return makePatience(kind,level,a);
}

function patienceKey(s,canonical=true){
  // Cards occupy codes 0..51, delimiters are outside that range. The down
  // count is always the first byte of each column. Never sort a pile itself.
  const str=a=>String.fromCharCode(...a);
  const cols=s.cols.map(k=>String.fromCharCode(s.down[k],...s.piles[k]));
  const cells=s.cells.map(k=>s.piles[k][0]??52);
  if(canonical){
    cells.sort();
    // The next Spider row is bound to physical column indices.
    if(s.kind!=='spider'||!s.stock.length)cols.sort();
  }
  return [s.kind,s.level,cols.join('|'),str(cells),str(s.homes.map(k=>s.piles[k].length)),
    str(s.stock),str(s.piles.w),str(s.sets.slice().sort())].join('~');
}

function patienceApply(s,m){
  return m.src==='stock'?patienceDraw(s):patienceMove(s,m.src,m.to);
}

// Copy only what the rule functions can change. An already exposed Spider
// board has no completed sets left except those a new move can uncover.
function patienceChild(s,m){
  const p={...s.piles},child={...s,piles:p,down:{...s.down}};
  if(s.kind==='spider')child.sets=s.sets.slice();
  if(m.src==='stock'){
    child.stock=s.stock.slice();
    if(s.kind==='spider')for(const k of s.cols)p[k]=p[k].slice();
    else p.w=p.w.slice();
  }else{
    const k=m.src.split(':')[0];
    p[k]=p[k].slice();
    p[m.to]=p[m.to].slice();
  }
  return patienceApply(child,m)?child:null;
}

function patienceMoves(s){
  const moves=[],p=s.piles,spider=s.kind==='spider';
  const cell=s.cells.find(k=>!p[k].length);
  const exchangeable=!spider||!s.stock.length;
  const empty=s.cols.find(k=>!p[k].length);
  const sources=[...s.cols,...s.cells];
  if(s.kind==='klondike')sources.push('w',...s.homes);
  for(const k of sources){
    const a=p[k],isCol=k[0]==='t';
    for(let i=a.length-1;i>=(isCol?s.down[k]:a.length-1)&&i>=0;--i){
      const c=a[i],single=i===a.length-1,src=isCol?k+':'+i:k;
      if(!single&&!patienceSequence([c,a[i+1]],spider))break;
      if(single){
        if(!spider&&k[0]!=='f'&&rank(c)===p['f'+suit(c)].length)
          moves.push({src,to:'f'+suit(c)});
        if(cell&&isCol)moves.push({src,to:cell});
      }
      for(const to of s.cols){
        if(k===to)continue;
        const d=p[to];
        if(!d.length){
          if(exchangeable&&(to!==empty||(isCol&&i===0)))continue;
          if(s.kind==='klondike'&&rank(c)!==12)continue;
        }else if(rank(d.at(-1))!==rank(c)+1||(!spider&&redSuit(d.at(-1))===redSuit(c)))continue;
        if(!single&&s.kind==='freecell'&&a.length-i>patienceLimit(s,to))continue;
        moves.push({src,to});
      }
    }
  }
  if(spider?s.stock.length&&s.cols.every(k=>p[k].length):s.kind==='klondike'&&(s.stock.length||p.w.length))
    moves.push({src:'stock'});
  return moves;
}

function spiderScore(s){
  let score=s.sets.length*200+s.stock.length*.4;
  for(const k of s.cols){
    const a=s.piles[k],down=s.down[k];
    score-=down*18;
    if(!a.length)score+=7;
    let run=1;
    for(let i=down+1;i<a.length;i++){
      const same=a[i-1]===a[i]+1&&suit(a[i-1])===suit(a[i]);
      if(same)score+=9+.4*run++;
      else{
        run=1;
        if(rank(a[i-1])===rank(a[i])+1)score+=3;
      }
    }
  }
  return score;
}

function patienceScore(s){
  if(s.kind==='spider')return spiderScore(s);
  if(s.kind==='klondike'){
    let score=-9*(s.stock.length+s.piles.w.length)-s.stock.length*.1;
    for(const k of s.homes)score+=s.piles[k].length*10;
    for(const k of s.cols){
      score-=s.down[k]*35;
      if(!s.piles[k].length)score+=4;
    }
    return score;
  }
  const p=s.piles;
  let score=0;
  for(const k of s.homes)score+=p[k].length*24;
  for(const k of s.cells)if(p[k].length)score-=7;
  for(const k of s.cols){
    const a=p[k];
    if(!a.length)score+=14;
    for(let i=a.length-1;i>=0;--i){
      const c=a[i];
      if(i&&patienceSequence([a[i-1],c],false))score+=5;
      if(rank(c)===p['f'+suit(c)].length)score-=3*(a.length-1-i);
    }
  }
  return score;
}

// Max-heap. Keep the full history as links of moves, not copies of the board.
class PatienceFrontier {
  items=[];
  push(node){
    const a=this.items;
    let i=a.length;
    while(i){
      const j=(i-1)>>1;
      if(a[j].score>=node.score)break;
      a[i]=a[j];i=j;
    }
    a[i]=node;
  }
  pop(){
    const a=this.items,first=a[0],last=a.pop();
    if(a.length){
      let i=0;
      while(2*i+1<a.length){
        let j=2*i+1;
        if(j+1<a.length&&a[j+1].score>a[j].score)j++;
        if(last.score>=a[j].score)break;
        a[i]=a[j];i=j;
      }
      a[i]=last;
    }
    return first;
  }
}

// Yield between expansions so the browser can cancel even from file://.
function* patienceSearch(start,{maxNodes=12000,maxMs=5000,maxOpen=3500,maxSeen=80000,routes=null}={}){
  const queue=new PatienceFrontier(),seen=new Set([patienceKey(start)]);
  const begin=performance.now();
  let expanded=0,pruned=false;
  const result=(status,moves=[])=>({status,moves,expanded,states:seen.size,pruned});
  if(patienceComplete(start))return result('solved');
  queue.push({s:start,score:0,parent:null,depth:0});
  while(queue.items.length){
    if(expanded>=maxNodes||seen.size>=maxSeen)return result('limit');
    if(performance.now()-begin>=maxMs)return result('timeout');
    const node=queue.pop(),{s}=node;
    node.s=null;
    ++expanded;
    for(const m of patienceMoves(s)){
      const next=patienceChild(s,m);
      if(!next)continue;
      const key=patienceKey(next);
      const tail=routes?.size&&routes.get(patienceKey(next,false));
      if(tail||patienceComplete(next)){
        const moves=tail?tail.moves.slice(tail.index).reverse():[];
        moves.push(m);
        for(let n=node;n.parent;n=n.parent)moves.push(n.m);
        return result('solved',moves.reverse());
      }
      if(seen.has(key))continue;
      seen.add(key);
      const depth=node.depth+1;
      queue.push({s:next,score:patienceScore(next)-depth*(s.kind==='spider' ? .65 : .4),parent:node,m,depth});
    }
    if(queue.items.length>maxOpen){
      queue.items.sort((a,b)=>b.score-a.score);
      queue.items.length=Math.floor(maxOpen*.65);
      pruned=true;
    }
    yield expanded;
  }
  return result(pruned?'limit':'exhausted');
}
