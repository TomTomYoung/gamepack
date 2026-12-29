"use strict";

// A small view of the actual Vector graph. Edit exposed inputs here. The JSON
// and SVG include all the individual pen paths, ports and groups for Vector.
function freecellStudio(redraw){
  const deck=freecellDeck,win=document.createElement('dialog');
  win.id='all-cards';
  win.setAttribute('aria-labelledby','deck-title');
  document.body.append(win);
  const q=s=>win.querySelector(s);
  const button=(id,title,extra='')=>'<button class="btn '+extra+'" data-fc="'+id+'">'+title+'</button>';
  const header=(left,title,right)=>'<header>'+left+'<h2 id="deck-title">'+title+'</h2>'+right+'</header>';
  const close=button('close','閉じる');
  const key=c=>'SHDC'[suit(c)]+ranks[rank(c)];
  let c=0,g,active,resize,menuY=0,ports=[],edges=[];
  const drafts=new Map();
  function stop(){resize?.disconnect();resize=null}
  function grid(){
    stop();
    ports=[];
    win.innerHTML=header(close,'カード一覧　52枚',button('court','絵札を編集','primary'))+
      '<div class="fc-note">札を選んで編集できます。反映した絵柄は、このゲームパックのトランプ全種で共通です。</div>'+
      '<div class="deck-grid">'+range(52).map(i=>'<button class="fc-tile" data-card="'+i+'" aria-label="'+nameCard(i)+'を編集">'+
        deck.face(i)+'</button>').join('')+'</div>';
    win.scrollTop=menuY;
  }
  function control(node){
    const p=node.values,id=node.id,label=node.title;
    let field;
    if(node.type==='solidColor')field='<input type="color" value="'+p.ink+'">';
    else if(id==='turn')field='<select><option value="1">右向き</option><option value="-1" '+(p.value<0?'selected':'')+'>左向き</option></select>';
    else field='<input type="range" min="'+p.low+'" max="'+p.high+'" step="0.01" value="'+p.value+'"><output>'+p.value+'</output>';
    return '<label class="fc-knob" data-src="'+id+'"><span>'+label+'</span>'+field+'</label>';
  }
  // Derive the connections by walking each component back to its sources.
  function links(outputs){
    const nodes=new Map(g.nodes.map(n=>[n.id,n])),inputs=new Set(deck.controls(g).map(n=>n.id));
    const edges=[];
    for(const to of outputs){
      const seen=new Set();
      function visit(id){
        if(seen.has(id))return;
        seen.add(id);
        if(inputs.has(id))edges.push({from:id,to});
        for(const source of Object.values(nodes.get(id).inputs))visit(source);
      }
      visit(to);
    }
    return edges;
  }
  function enhance(id){
    active=id;
    const lit=new Set([id]);
    for(const wire of win.querySelectorAll('.fc-wires path')){
      const hit=wire.dataset.from===id||wire.dataset.to===id;
      wire.classList.toggle('lit',hit);
      if(hit){lit.add(wire.dataset.from);lit.add(wire.dataset.to)}
    }
    for(const el of win.querySelectorAll('[data-src],[data-dest]'))
      el.classList.toggle('lit',lit.has(el.dataset.src||el.dataset.dest));
  }
  function wire(edges){
    const r=q('.fc-map').getBoundingClientRect();
    q('.fc-wires').innerHTML=edges.map(({from,to})=>{
      const a=q('[data-src="'+from+'"]').getBoundingClientRect(),b=q('[data-dest="'+to+'"]').getBoundingClientRect();
      const x=a.right-r.left,y=a.top+a.height/2-r.top,u=b.left-r.left,v=b.top+b.height/2-r.top,h=(u-x)*.54;
      return '<path data-from="'+from+'" data-to="'+to+'" d="M'+x+' '+y+' C'+(x+h)+' '+y+' '+(u-h)+' '+v+' '+u+' '+v+'"/>';
    }).join('');
    enhance(active);
  }
  function paint(){
    const run=cardGraph.render(g);
    q('.fc-result').innerHTML=svg(run('output'),'0 0 100 137','fc-face');
    for(const el of win.querySelectorAll('[data-dest]')){
      const id=el.dataset.dest;
      const bounds=rank(c)<10?'0 16 100 105':'0 0 100 100';
      el.querySelector('span').innerHTML=svg(run(id),bounds,'fc-face');
    }
  }
  function patchBay(){
    const config=deck.sockets(g);
    ports=config.ports;
    if(!ports.length)return '';
    return '<div class="fc-patch"><b>色の配線</b><select aria-label="色の出力元" id="fc-from">'+
      config.colors.map(n=>'<option value="'+n.id+'">'+n.title+'</option>').join('')+
      '</select><span>→</span><select aria-label="色の接続先" id="fc-to">'+
      ports.map(p=>'<option value="'+p.key+'">'+p.label+'</option>').join('')+'</select></div>';
  }
  function syncSocket(port){
    if(!port)return;
    q('#fc-to').value=port.key;
    q('#fc-from').value=port.node.inputs[port.field];
  }
  function edit(i){
    stop();
    c=i;
    g=drafts.get(i)||deck.current(c);drafts.set(c,g);
    const inputs=deck.controls(g),court=rank(c)>=10;
    const ids=court?['mass','neck','robe','face','locks','beardLength','headPose','oriented']:['picture'];
    const parts=ids.map(id=>g.nodes.find(n=>n.id===id)).filter(Boolean);
    edges=links(parts.map(n=>n.id));
    active=court?'gold':inputs[0].id;
    const original=court?button('original',svg(deck.portrait(c),'8 26.5 84 84','fc-thumb')+'元の絵柄に戻す','fc-original'):'';
    const status=court?'盤面は'+(deck.illustrated(c)?'元のイラスト':'ノード絵')+' ・ ': '';
    win.innerHTML=header(button('grid','‹ 一覧'),nameCard(c)+'　ノード編集',close)+
      '<div class="fc-work"><section class="fc-output"><div class="fc-result"></div>'+
      patchBay()+'<div class="fc-actions">'+button('apply',court?'ノード絵を反映':'この札に反映','primary')+button('reset','初期値')+
      original+
      button('json','Vector用JSON')+button('svg','SVG')+
      button('load','ノードJSONを読み込む','fc-load')+'<input type="file" hidden accept=".json,application/json"></div>'+
      '<div class="fc-status" role="status">'+status+g.nodes.length+'ノード ・ '+g.groups.length+'グループ</div></section>'+
      '<div class="fc-map"><svg class="fc-wires" aria-hidden="true"></svg>'+
      '<section class="fc-inputs"><h3>入力</h3>'+inputs.map(control).join('')+'</section>'+
      '<section class="fc-parts"><h3>接続先</h3>'+parts.map(p=>'<button data-dest="'+p.id+'"><span></span>'+
        ({mass:'後ろ髪',neck:'首',robe:'衣装',face:'顔',locks:'前髪',beardLength:'ひげ',headPose:rank(c)===10?'羽根帽子':'王冠',oriented:'人物全体',picture:'中央の模様'}[p.id])+'</button>').join('')+'</section></div></div>'+
      '<div class="fc-note">'+(court?'プレビューと書き出しはノード絵です。':'')+'部品を押すと、つながる入力が光ります。曲線や全配線は Vector の「ノードJSONを開く」で編集できます。</div>';
    syncSocket(ports.find(p=>p.group==='grp_regalia')||ports[0]);
    const reader=q('input[type=file]');
    reader.onchange=async()=>{
      const file=reader.files[0];
      if(!file)return;
      reader.value='';
      try{
        if(file.size>1024000)throw Error('JSONのサイズが上限を超えています。');
        const text=await file.text();
        if(!reader.isConnected)return;
        const changed=deck.restore(c,JSON.parse(text));
        drafts.set(c,changed);edit(c);
        q('.fc-status').textContent='読込完了 ・ 盤面に未反映';
      }catch(error){
        if(reader.isConnected)q('.fc-status').textContent=error instanceof SyntaxError||error instanceof TypeError?'JSONを確認してください。':error.message;
      }
    };
    win.scrollTop=0;
    paint();
    resize=new ResizeObserver(()=>wire(edges));
    resize.observe(q('.fc-map'));wire(edges);
  }
  function download(format){
    const file=new Blob([format==='svg'?deck.standalone(g):JSON.stringify(g)],{type:format==='svg'?'image/svg+xml':'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file);a.download=key(c)+(format==='svg'?'.svg':'.nodes.json');
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  win.oninput=e=>{
    if(e.target.id==='fc-from'||e.target.id==='fc-to'){
      const port=ports.find(p=>p.key===q('#fc-to').value);
      if(e.target.id==='fc-to'){
        syncSocket(port);enhance(port.node.inputs[port.field]);return;
      }
      port.node.inputs[port.field]=e.target.value;
      edges=links(Array.from(win.querySelectorAll('[data-dest]'),el=>el.dataset.dest));
      active=e.target.value;wire(edges);paint();
      q('.fc-status').textContent='配線を変更 ・ 盤面に未反映';return;
    }
    const id=e.target.closest('[data-src]')?.dataset.src;
    if(!id)return;
    const node=g.nodes.find(n=>n.id===id);
    if(node.type==='solidColor')node.values.ink=e.target.value;
    else{
      node.values.value=Number(e.target.value);
      const output=e.target.parentNode.querySelector('output');
      if(output)output.value=node.values.value;
    }
    enhance(id);paint();q('.fc-status').textContent='編集中 ・ 盤面に未反映';
  };
  win.onclick=e=>{
    const el=e.target.closest('button,[data-src]');
    if(!el)return;
    const d=el.dataset;
    if(d.src||d.dest){
      const part=({mass:'backHair',beardLength:'beard',headPose:'regalia'})[d.dest]||d.dest;
      if(d.dest)syncSocket(ports.find(p=>p.group==='grp_'+part));
      enhance(d.src||d.dest);return;
    }
    if(d.card!==undefined||d.fc==='court'){menuY=win.scrollTop;edit(d.fc==='court'?12:+d.card);return}
    switch(d.fc){
      case 'grid':grid();break;
      case 'close':win.close();break;
      case 'load':q('input[type=file]').click();break;
      case 'reset':drafts.set(c,deck.graph(c));edit(c);q('.fc-status').textContent='初期値 ・ 盤面に未反映';break;
      case 'original':{
        const persisted=deck.set(c,deck.current(c),false);
        redraw();q('.fc-status').textContent=persisted?nameCard(c)+' を元の絵柄に戻しました':'この画面のみ元の絵柄に戻しました。保存は無効です';break;
      }
      case 'apply':{
        const persisted=deck.set(c,g);
        redraw();q('.fc-status').textContent=persisted?nameCard(c)+' を盤面に反映しました':'この画面のみに反映しました。保存は無効です';break;
      }
      case 'json':case 'svg':download(d.fc);break;
    }
  };
  win.onclose=()=>{stop();win.remove()};
  win.addEventListener('keydown',e=>e.stopPropagation());
  grid();win.showModal();
  return ()=>{stop();win.remove()};
}
