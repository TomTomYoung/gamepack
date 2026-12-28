"use strict";

// Each catalog record is [seed, expanded positions, encoded solution].
// '.' draws/recycles. Otherwise read source, two base-36 index digits (tableau only), destination.
const patiencePiles=[
  ...range(10).map(i=>'t'+i),...range(4).map(i=>'r'+i),...range(4).map(i=>'f'+i),'w'
];
function patienceDecode(code){
  const moves=[];
  for(let i=0;i<code.length;){
    if(code[i]==='.'){moves.push({src:'stock'});i++;continue}
    let src=patiencePiles[parseInt(code[i++],36)];
    if(src?.startsWith('t')){
      const n=parseInt(code.slice(i,i+2),36);i+=2;
      if(!Number.isInteger(n))return [];
      src+=':'+n;
    }
    const to=patiencePiles[parseInt(code[i++],36)];
    if(!src||!to)return [];
    moves.push({src,to});
  }
  return moves;
}

function patienceDifficulty(length,expanded){
  return Math.round(length+12*Math.log2(expanded/length));
}

// A proof is only installed after replay with the actual rules. Physical
// positions matter for playback, even where they are equivalent to the search.
function patienceProof(start,moves){
  const s=structuredClone(start),route=new Map();
  for(let index=0;index<moves.length;index++){
    if(patienceComplete(s))return null;
    route.set(patienceKey(s,false),{moves,index});
    if(!patienceApply(s,moves[index]))return null;
  }
  return patienceComplete(s)?route:null;
}

function patienceCatalog(kind,level){
  const records=patienceLibrary[kind+level];
  return records.map(([seed,expanded,code],i)=>({
    seed,expanded,code,id:i+1,grade:1+Math.floor(3*i/records.length)
  }));
}

function patienceDeal(kind,level,filter,previousSeed,number){
  if(!number&&filter==='random')return {initial:makePatience(kind,level),route:new Map()};
  const choices=patienceCatalog(kind,level).filter(d=>
    number?d.id===number:filter==='any'||filter===String(d.grade));
  // Try a different seed first. Never silently substitute an unchecked deal.
  const pool=choices.filter(d=>d.seed!==previousSeed);
  for(const deal of shuffle(pool.length?pool:choices)){
    const initial=patienceSeeded(kind,level,deal.seed);
    const route=patienceProof(initial,patienceDecode(deal.code));
    if(route)return {initial,route,deal};
  }
  return null;
}
