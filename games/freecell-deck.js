"use strict";

// Shared by all the playing-card tables, menus and the node editor.
// Indices and pips are paths so the same shapes fit the exposed strip on
// every platform, including browsers that substitute emoji for suit symbols.
const freecellDeck=(()=>{
  // Each suit is centered at (0,0) in a 20 × 20 box. Order follows cards.js.
  const shapes=[
    'M0-10C-3-6-9.5-3-9.5 2C-9.5 6.6-4 8.7-1 5Q-1.3 8-4 10H4Q1.3 8 1 5C4 8.7 9.5 6.6 9.5 2C9.5-3 3-6 0-10Z',
    'M0 9.5C-2.4 6-10 1-10-4C-10-10-2.8-11.7 0-6.5C2.8-11.7 10-10 10-4C10 1 2.4 6 0 9.5Z',
    'M0-10L8.3 0L0 10L-8.3 0Z',
    'M-2.8-1C-7.2-4-5.1-10 0-10C5.1-10 7.2-4 2.8-1C11-5 12.8 7 5.6 7.2Q2.5 7.4 1 5Q1.5 8 4 10H-4Q-1.5 8-1 5Q-2.5 7.4-5.6 7.2C-12.8 7-11-5-2.8-1Z'
  ];
  // Bold condensed lettering, 22 units tall. The ten has a wider advance.
  const letters={
    A:'M0 22 6.5 0H12L18.5 22H13.6L12.4 17H6L4.7 22ZM7 13H11.4L9.2 4.9Z',
    2:'M.6 6.8Q1 0 8 0C15.8 0 18 7.7 12.1 13L6.8 18H16V22H.5V18L9 9.9C12.4 6.7 10.8 4 8 4Q5 4 5 7.2Z',
    3:'M.6 6Q1 0 8 0C16 0 17.4 8.1 12.3 10.3C18.5 12.6 16.5 22.3 8 22.3Q.6 22.3 0 15.5L4.5 15Q5 18.5 8.1 18.5C13 18.5 12.9 12.5 7.4 12.5H5.6V9H7.4C12.2 9 11.9 3.7 8 3.7Q5.5 3.7 5 6.6Z',
    4:'M0 13.5 9.4 0H14V13H17V17H14V22H9.6V17H0ZM4.6 13H9.6V5.6Z',
    5:'M1.8 0H15V4H5.6L5 8.3C10.7 5.4 16.5 8.9 16.5 14.5C16.5 24.2 1.7 25.1 0 16.1L4.5 15.4C5.4 20 12 19.3 12 14.8C12 11.1 7.7 9.2 4.6 12.6L.6 12Z',
    6:'M16 5 12 6.2Q11 3.7 8.6 3.7Q5 3.7 4.6 10C8.7 5 16.7 8.2 16.7 14.6C16.7 24.8 0 26.1 0 11.5Q0 0 8.8 0Q14.5 0 16 5ZM5 14.7C5 19.9 12.1 19.9 12.1 14.7C12.1 9.7 5 9.7 5 14.7Z',
    7:'M0 0H16V3.6Q8.7 13.5 8.6 22H3.4Q3.9 13.8 10.8 4H0Z',
    8:'M3.6 10.3C-2 7 .9 0 8.2 0S18.4 7 12.8 10.3C19.4 13.5 16.8 22.2 8.2 22.2S-3 13.5 3.6 10.3ZM5.2 6.3C5.2 10.1 11.2 10.1 11.2 6.3S5.2 2.5 5.2 6.3ZM4.6 15.5C4.6 19.8 11.8 19.8 11.8 15.5S4.6 11.2 4.6 15.5Z',
    10:'M0 4 5 0H8V22H3.7V5.7L0 8ZM11 11Q11 0 18.7 0T26.4 11 18.7 22 11 11ZM15.5 11Q15.5 18.2 18.7 18.2T21.9 11 18.7 3.8 15.5 11Z',
    J:'M9.5 0H14.3V15Q14.3 22.2 7 22.2Q0 22.2 0 14.6H4.4Q4.4 18.2 7 18.2T9.5 15Z',
    Q:'M14.5 20.6Q12.5 22 9 22Q0 22 0 11T9 0 18.2 11Q18.2 15.4 16.8 17.8L19.4 20.3 17.1 23ZM11 17.5 8.2 15 10.5 12.4 13.2 14.7Q13.7 13.4 13.7 11Q13.7 3.9 9 3.9T4.6 11 9 18Q10 18 11 17.5Z',
    K:'M0 0H4.7V9.4L12.2 0H17.9L10 9.4 18.5 22H12.8L6.9 13 4.7 15.6V22H0Z'
  };
  // Align the suit to each rank's right edge, including the wider ten.
  const rightEdge=[18.5,16,16,17,16.5,16.7,16,16.6,16.7,26.4,14.3,19.4,18.5];
  const cornerScale=.59;
  function graph(c){
    const s=suit(c),n=rank(c)+1,r=ranks[n-1],red=s===1||s===2;
    const b=cardGraph.builder(),{group,pen,pose,color,slider,stack}=b;
    group('cardColors','紙とインク',()=>{
      color('paperColor','台紙','#ffffff');
      color('suitColor',red?'赤のインク':'黒のインク',red?'#cf162f':'#11233c');
    });
    pen('paper','角丸の台紙','M9.5 .55H90.5Q99.45 .55 99.45 9.5V127.5Q99.45 136.45 90.5 136.45H9.5Q.55 136.45 .55 127.5V9.5Q.55 .55 9.5 .55Z','paperColor',1.1,'#172e3d');
    pen('symbol','共通のマーク',shapes[s],'suitColor');
    group('corner','左上の数字とマーク',()=>{
      const paths=cardGraph.curves(letters[r==='9'?6:r]);
      const holes={'4':1,'6':1,'8':2,'9':1,'10':1,A:1,Q:1}[r]||0;
      const glyph=pen('glyph','数字・英字の輪郭',paths.slice(0,paths.length-holes),'suitColor');
      const face=holes?stack('letter','文字の抜き',[glyph,pen('counter','文字の内側',paths.slice(-holes),'paperColor')]):glyph;
      const text=r==='9'?pose('nine','6を回転',face,{angle:180,dx:16.7,dy:22}):face;
      // The widest suit has a half-width of 5.9, leaving 4.6 units of white.
      const x=rightEdge[n-1]+10.5;
      const small=pose('small','左上のマーク','symbol',{dx:x,dy:11,sx:cornerScale,sy:cornerScale});
      stack('index','数字とマーク',[text,small]);
    });
    pose('upper','左上へ配置','index',{dx:6,dy:5});
    pose('reverse','右下へ反転','index',{dx:94,dy:132,sx:.88,sy:.88,angle:180});

    if(n>10)freecellCourt(b,s,n);
    else group('field',n===1?'エースの装飾':n+'個のマーク',()=>{
      const layers=[];
      if(n===1){
        const star='M0-5L1.5-1.5L5 0L1.5 1.5L0 5L-1.5 1.5L-5 0L-1.5-1.5Z';
        color('foil','金箔','#cf8a1e');
        pen('spark','飾りの星',star,'foil');
        layers.push(pose('star1','左の星','spark',{dx:17,dy:39}),
          pose('star2','右の星','spark',{dx:83,dy:98}));
        slider('aceScale','中央のマークの倍率',2.8,2.15,3.06);
        pen('rim','金の輪郭',shapes[s],'paperColor',.52,'foil');
        layers.push(pose('outline','金縁','rim',{dx:50,dy:68.5,sx:3.25,sy:3.25}),
          pose('ace','中央のマーク','symbol',{dx:50,dy:68.5},{sx:'aceScale',sy:'aceScale'}));
      }else{
        const size=n<=3?23:n<=5?22:n<=8?20:17;
        slider('pipScale','マークの倍率',size/20,.63,size/20+.04);
        const pip=(x,y)=>layers.push(pose('pip'+layers.length,'マーク '+(layers.length+1),'symbol',
          {dx:x,dy:y,angle:y>68.5?180:0},{sx:'pipScale',sy:'pipScale'}));
        const row=y=>{pip(28,y);pip(72,y)};
        if(n<=3){pip(50,42);pip(50,95);if(n===3)pip(50,68.5)}
        else if(n<=5){row(42);row(95);if(n===5)pip(50,68.5)}
        else if(n<=8){row(41);row(68.5);row(96);if(n>=7)pip(50,54.75);if(n===8)pip(50,82.25)}
        else{[40,59,78,97].forEach(row);if(n===9)pip(50,68.5);else{pip(50,49.5);pip(50,87.5)}}
      }
      stack('picture','中央の絵柄',layers);
    });
    const card=group('all','台紙と絵柄を合成',()=>stack('card','札の合成',['paper','upper','picture','reverse']));
    return {...b.finish(card),cardId:c};
  }

  // The original illustration sheet has suits across, J/Q/K down.
  function portrait(c){
    const [y,size]=[[0,350],[350,350],[705,366]][rank(c)-10];
    const x=180+360*suit(c)-size/2;
    return '<svg x="10" y="28.5" width="80" height="80" viewBox="'+[x,y,size,size].join(' ')+'" overflow="hidden">'+
      '<image href="assets/freecell/court.webp" width="1448" height="1086"/></svg>';
  }
  // Jokers do not have a rank or suit. Keep the two physical cards distinct.
  function joker(second){
    const dark='#11233c',red='#cf162f',gold='#ffbf22';
    const a=second?red:dark,b=second?dark:red;
    const corner='<g fill="'+a+'"><path d="'+letters.J+'"/><path transform="translate(18 0)" d="'+letters.K+'"/>'+
      '<path d="M46 4L48 9L53 11L48 13L46 18L44 13L39 11L44 9Z"/></g>';
    const jester=`<g stroke="${dark}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
      <path fill="${b}" d="M18 97Q27 88 37 89H63Q74 89 82 97L74 98L70 105L59 100L50 107L41 100L30 105L26 98Z"/>
      <path fill="#fff3d9" d="M22 62C22 110 78 110 78 62Z"/>
      <path fill="${a}" d="M22 70Q14 39 49 32Q45 45 51 60Q70 35 88 52Q79 53 78 70Z"/>
      <path fill="${b}" d="M49 60Q61 24 75 40Q64 38 64 63L47 65Q32 40 13 54Q15 39 29 42Q43 44 49 60Z"/>
      <path fill="${gold}" d="M20 61Q50 53 80 61L78 70Q50 63 22 70Z"/>
      <path fill="${red}" d="M43 62L50 56L57 62L50 68Z"/>
      <path fill="none" stroke-width="3.6" d="M32 76Q36 70 40 76M60 76Q64 70 68 76"/>
      <path fill="${red}" d="M40 84Q50 88 60 84Q50 98 40 84Z"/>
      <circle cx="50" cy="79" r="3.2" stroke="none" fill="${red}"/>
      ${[[13,54],[49,32],[75,40],[88,52]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+gold+'"/>').join('')}</g>`;
    return svg('<g class="fc-index" transform="translate(6 5)">'+corner+'</g><g class="fc-picture">'+jester+
      '</g><g class="fc-reverse" transform="translate(94 132) rotate(180) scale(.88)">'+corner+'</g>','0 0 100 137','fc-face fc-joker');
  }
  const jokers=[joker(false),joker(true)];
  // The table provides its own interactive background. Keep the corner
  // separate so it can grow in narrow columns without changing the art.
  function preview(g,covered=false,illustrated=false){
    const draw=cardGraph.render(g);
    const art=covered?'':'<g class="fc-picture">'+(illustrated?portrait(g.cardId):draw('picture'))+'</g><g class="fc-reverse">'+draw('reverse')+'</g>';
    return svg('<g class="fc-index" transform="translate(6 5)">'+draw('index')+'</g>'+art,'0 0 100 137',illustrated?'fc-face fc-illustrated':'fc-face');
  }
  function standalone(g){
    const json=JSON.stringify(g).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="548" viewBox="0 0 100 137"><g data-vector-nodes="'+json+'">'+cardGraph.render(g)('output')+'</g></svg>';
  }
  const cache=new Map(),key=c=>'fc.vector.'+c;
  function controls(g){
    return g.nodes.filter(n=>n.type==='sliderValue'||n.type==='solidColor'&&!['paperColor','suitColor','ink'].includes(n.id));
  }
  // The quick editor only offers compatible colour sockets in the court.
  // Rank and suit ink are fixed so the card stays identifiable in the game.
  function sockets(g){
    const colors=controls(g).filter(n=>n.type==='solidColor');
    const ports=[];
    for(const group of g.groups.filter(x=>x.id.startsWith('grp_'))){
      for(const node of g.nodes.filter(n=>n.type==='penPaths'&&group.members.includes(n.id))){
        for(const field of ['fill','ink']){
          if(!colors.some(n=>n.id===node.inputs[field]))continue;
          ports.push({key:node.id+'_'+field,group:group.id,node,field,
            label:group.title+' / '+node.title+(field==='ink'?'・線':'')});
        }
      }
    }
    return {colors,ports};
  }
  // Bring edited art back from Vector. Rebuild trusted node definitions,
  // labels and geometry links locally. Never insert markup from an import.
  function restore(c,data){
    const g=graph(c);
    function check(ok,msg='元のノード構成と入力範囲を保ってください。'){
      if(!ok)throw Error(msg);
    }
    check(data?.version===1&&data.cardId===c,'この札から書き出したノードJSONを選んでください。');
    check(Array.isArray(data.nodes)&&data.nodes.length===g.nodes.length);
    const byId=new Map(data.nodes.map(n=>[n.id,n]));
    const {colors,ports}=sockets(g);
    const fields=new Set(ports.map(p=>p.key)),swatches=new Set(colors.map(n=>n.id));
    const fixed=new Set(['paperColor','suitColor','paper','upper','reverse','glyph','counter','nine','small']);
    let total=0;
    for(const n of g.nodes){
      const v=byId.get(n.id);
      check(v&&v.type===n.type&&v.inputs&&v.values&&Object.keys(v.inputs).length===Object.keys(n.inputs).length);
      for(const [k,src] of Object.entries(n.inputs)){
        if(fields.has(n.id+'_'+k)&&swatches.has(v.inputs[k]))n.inputs[k]=v.inputs[k];
        else check(v.inputs[k]===src);
      }
      for(const [k,old] of Object.entries(n.values)){
        const value=v.values[k];
        if(value===old)continue;
        // Migrate the previous fixed corner size and offset in saved graphs and JSON.
        if(n.id==='small'){
          if((k==='sx'||k==='sy')&&(value===1.05||value===.62))continue;
          if(k==='dx'){
            const r=rank(c);
            if(value===rightEdge[r]+12||value===(r===9?41:r===10?29:33))continue;
          }
        }
        check(!fixed.has(n.id));
        if(typeof old==='number'){
          check(Number.isFinite(value)&&Math.abs(value)<=1000);
          if(k==='low'||k==='high')check(false);
          if(k==='value')check(value>=n.values.low&&value<=n.values.high&&(n.id!=='turn'||Math.abs(value)===1));
          if(k==='steps')check(Number.isInteger(value)&&value>=4&&value<=80);
          if(k==='width'||k==='opacity')check(value>=0&&value<=100);
          if(k==='sx'||k==='sy')check(Math.abs(value)<=10);
          if(k==='shear')check(Math.abs(value)<=85);
        }else check(old.startsWith('#')&&typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value));
        n.values[k]=value;
      }
      if(n.type==='penPaths'){
        if(fixed.has(n.id))check(JSON.stringify(v.strokes)===JSON.stringify(n.strokes));
        check(Array.isArray(v.strokes)&&v.strokes.length>0&&v.strokes.length<=128);
        for(const a of v.strokes){
          check(Array.isArray(a)&&a.length>=8&&(a.length-2)%6===0&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1000));
          total+=a.length;
        }
        check(total<=20000);
        n.strokes=structuredClone(v.strokes);
      }
    }
    return g;
  }
  const staged=new Map();
  const saved=c=>staged.get(c)||read(key(c),null);
  function current(c,data=saved(c)){
    if(!data)return graph(c);
    try{return restore(c,data)}catch{return graph(c)}
  }
  // Store the display choice outside the editable Vector graph. Returning
  // to the original illustration keeps the last saved node edits intact.
  function illustrated(c,data=saved(c)){
    return rank(c)>=10 && data?.showNodes!==true;
  }
  function set(c,g,showNodes=true){
    const data=rank(c)>=10?{...g,showNodes}:g;
    staged.set(c,structuredClone(data));
    save(key(c),data);
    cache.delete(c);
    return JSON.stringify(read(key(c),null))===JSON.stringify(data);
  }
  function face(c,covered=false){
    if(c===52||c===53)return jokers[c-52];
    if(!cache.has(c)){
      const data=saved(c),g=current(c,data);
      cache.set(c,[preview(g,false,illustrated(c,data)),preview(g,true)]);
    }
    return cache.get(c)[Number(covered)];
  }
  const homes=shapes.map(d=>svg('<path fill="currentColor" d="'+d+'"/>','-11 -11 22 22','fc-home'));
  return {face,homes,graph,preview,standalone,controls,sockets,current,set,restore,illustrated,portrait};
})();
