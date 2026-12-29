"use strict";

// Vector v1. All geometry is editable cubic control points. The game needs
// only seven of Vector's node types. It never runs code from a drawing.
const cardGraph=(()=>{
  const round=n=>+n.toFixed(5);
  const slots={join:['a','b'],compose:['back','lower','mid','upper','top']};

  // Expand the compact absolute path notation used by the recipes into
  // penPaths strokes. Preserve quadratic and reflected handles exactly.
  function curves(d){
    const t=d.match(/[A-Z]|-?(?:\d+\.?\d*|\.\d+)/g),paths=[];
    let i=0,cmd,x=0,y=0,handle=null,a;
    const take=()=>Number(t[i++]),pair=()=>[take(),take()];
    const reflect=()=>handle?[2*x-handle[0],2*y-handle[1]]:[x,y];
    while(i<t.length){
      if(/[A-Z]/.test(t[i]))cmd=t[i++];
      if(cmd==='Z'){handle=null;cmd='';continue}
      if(cmd==='M'){a=pair();[x,y]=a;paths.push(a);cmd='L';handle=null;continue}
      let first=[x,y],last,end,h=null;
      switch(cmd){
        case 'L':end=pair();break;
        case 'H':end=[take(),y];break;
        case 'V':end=[x,take()];break;
        case 'C':case 'S':
          first=cmd==='C'?pair():reflect();h=last=pair();end=pair();break;
        case 'Q':case 'T':
          h=cmd==='Q'?pair():reflect();end=pair();
          first=first.map((p,j)=>(p+2*h[j])/3);
          last=end.map((p,j)=>(p+2*h[j])/3);break;
        default:throw Error('Bad curve: '+d);
      }
      a.push(...first,...(last||end),...end);[x,y]=end;handle=h;
    }
    return paths.map(pts=>pts.map(round));
  }
  function oval(x,y,rx,ry=rx){
    const a=rx*.552285,b=ry*.552285;
    return 'M'+[x-rx,y]+'C'+[x-rx,y-b,x-a,y-ry,x,y-ry,x+a,y-ry,x+rx,y-b,x+rx,y,x+rx,y+b,x+a,y+ry,x,y+ry,x-a,y+ry,x-rx,y+b,x-rx,y];
  }

  function builder(){
    const nodes=[],groups=[],items=new Map(),root=[];
    let scope=root;
    function put(type,id,title,values={},inputs={}){
      const n={id,type,title,x:0,y:0,values,inputs};
      if(items.has(id))throw Error('Duplicate node: '+id);
      nodes.push(n);items.set(id,n);scope.push(id);
      return id;
    }
    function group(id,title,build){
      const parent=scope,members=[];
      scope=members;
      const result=build();
      scope=parent;
      const g={id,title,members,x:0,y:0};
      items.set(id,g);groups.push(g);scope.push(id);
      return result;
    }
    const color=(id,title,ink)=>put('solidColor',id,title,{ink});
    const slider=(id,title,value,low,high)=>put('sliderValue',id,title,{value,low,high});
    function pen(id,title,path,fill,width=0,ink='ink'){
      const inputs={};
      const pigment=(key,p)=>{
        if(!p)return '#ffffff';
        if(p[0]==='#')return p;
        inputs[key]=p;return items.get(p).values.ink;
      };
      const values={form:fill?'closed':'open',fill:pigment('fill',fill),
        ink:pigment('ink',width?ink:null),width,opacity:100,steps:7};
      put('penPaths',id,title,values,inputs);
      items.get(id).strokes=typeof path==='string'?curves(path):path;
      return id;
    }
    function pose(id,title,geometry,options={},links={}){
      const values={cx:0,cy:0,dx:0,dy:0,sx:1,sy:1,angle:0,shear:0,...options};
      for(const [k,v] of Object.entries(links))values[k]=items.get(v).values.value;
      return put('layerPose',id,title,values,{geometry,...links});
    }
    function stack(id,title,list){
      let batch=list.filter(Boolean),part=0;
      while(batch.length>1){
        const next=[];
        for(let i=0;i<batch.length;){
          if(i+1===batch.length){next.push(batch[i++]);continue}
          const type=batch.length-i>=5?'compose':'join';
          const inputs=Object.fromEntries(slots[type].map(k=>[k,batch[i++]]));
          const final=i===batch.length&&!next.length;
          next.push(put(type,final?id:id+'_'+(++part),final?title:title+' '+part,{},inputs));
        }
        batch=next;
      }
      return batch[0];
    }
    // Compute depths within each editing group, collapsing its child groups
    // to one block for routing. Rows leave space for expanded input ports.
    function layout(ids){
      const columns=[],depth=new Map(),owner=new Map();
      function visit(id,top){
        const item=items.get(id);
        if(item.members)item.members.forEach(k=>visit(k,top));
        else owner.set(id,top);
      }
      for(const id of ids){
        const n=items.get(id);
        if(n.members)layout(n.members);
        visit(id,id);
      }
      for(const id of ids){
        const sources=new Set();
        let column=0;
        for(const [key,top] of owner)if(top===id){
          for(const from of Object.values(items.get(key).inputs)){
            const prev=owner.get(from);
            if(prev!==id)sources.add(from);
            if(prev&&prev!==id)column=Math.max(column,(depth.get(prev)??0)+1);
          }
        }
        depth.set(id,column);
        const n=items.get(id);
        const height=n.members?240+34*sources.size:186+37*Object.keys(n.values).length;
        (columns[column]??=[]).push([n,height]);
      }
      columns.forEach((col,i)=>{
        let y=-Math.round(col.reduce((sum,p)=>sum+p[1],0)/2);
        for(const [item,h] of col){item.x=i*305;item.y=y;y+=h}
      });
    }
    function finish(geometry){
      put('output','output','カードを出力',{},{geometry});
      layout(root);
      return {version:1,nodes,groups};
    }
    return {group,color,slider,pen,pose,stack,finish};
  }

  // Evaluate connections, including the shared mark and the mirrored index.
  // Graphs are built locally. Only the colour and number inputs are persisted.
  function render(graph){
    const nodes=new Map(graph.nodes.map(n=>[n.id,n])),cache=new Map();
    function run(id){
      if(cache.has(id))return cache.get(id);
      const n=nodes.get(id),p={...n.values};
      for(const [k,v] of Object.entries(n.inputs))p[k]=run(v);
      let out;
      switch(n.type){
        case 'solidColor':out=p.ink;break;
        case 'sliderValue':out=Math.min(p.high,Math.max(p.value,p.low));break;
        case 'penPaths':{
          const closed=p.form==='closed',fill=closed?p.fill:'none';
          out=n.strokes.map(s=>'<path d="M'+s[0]+' '+s[1]+'C'+s.slice(2).join(' ')+(closed?'Z':'')+'" fill="'+fill+'" stroke="'+p.ink+'" stroke-width="'+p.width+'" stroke-linejoin="round" opacity="'+p.opacity/100+'"/>').join('');
          break;
        }
        case 'layerPose':
          out='<g transform="translate('+round(p.cx+p.dx)+' '+round(p.cy+p.dy)+') rotate('+p.angle+') skewX('+p.shear+') scale('+p.sx+' '+p.sy+') translate('+(-p.cx)+' '+(-p.cy)+')">'+p.geometry+'</g>';break;
        case 'join':case 'compose':out=slots[n.type].map(k=>p[k]).join('');break;
        case 'output':out=p.geometry;break;
        default:throw Error(n.type);
      }
      cache.set(id,out);return out;
    }
    return run;
  }
  return {builder,render,curves,oval};
})();
