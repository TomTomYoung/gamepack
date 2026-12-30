"use strict";

// A court is a recipe for ordinary Vector nodes. Units here are a 100-unit
// portrait square, with a pivot at the center. Each layer has its own wires.
function freecellCourt(b,s,n){
  const {group,pen,pose,stack,color,slider}=b, oval=cardGraph.oval;
  const jack=n===11,queen=n===12,king=n===13;
  const direction=([1,-1,1,-1][s])*(king?-1:1);
  const fabrics=[
    ['#1453c4','#102a6b','#6abff6'],['#df2340','#861639','#ff8d6d'],
    ['#ed4b23','#991a24','#ff9753'],['#008566','#054856','#52d6a0']
  ];
  const hairTones=[
    ['#183053','#48669b'],['#f1ac34','#ffe48c'],
    ['#a72b18','#f16a33'],['#522032','#a35135']
  ];
  const [coat,shade,light]=fabrics[s];
  const [hair,shine]=king&&s===1?['#f8f4da','#b2bccb']:hairTones[s];
  group('courtColors','人物の配色',()=>{
    color('ink','輪郭・瞳','#131d3b');color('gold','金細工','#ffcc37');
    color('cloth','衣装・宝石',coat);color('velvet','衣装の影',shade);
    if(jack)color('satin','衣装の光',light);
    color('hair',king?'髪・ひげ':'髪',hair);
    color('shine','髪の束',shine);color('skin','肌',['#ffdebc','#ffe2c2','#ffc892','#e7a36b'][s]);
    color('tan','肌の影',['#e9946b','#f4ab79','#e9894e','#b96042'][s]);
  });
  group('courtControls','人物の寸法',()=>{
    slider('turn','顔の向き',direction,-1,1);
    slider('volume','髪の広がり',[1,.97,1.035,.99][s],.91,1.07);
    slider('headdress',jack?'帽子の傾き':'冠の傾き',[0,3,-3,1][s],-7,7);
    slider('height',jack?'帽子の高さ':'冠の高さ',1,.8,1.06);
    slider('gaze','眉の傾き',queen?0:[-5,4,0,-1][s],-12,12);
    if(king)slider('length','ひげの長さ',[1,.94,1.03,.87][s],.78,1.05);
  });

  // Each pen layer is a node. Like-coloured ornament repeats are multiple
  // editable cubic strokes on the same node, never a flattened drawing.
  function part(key,title,make){
    return group('grp_'+key,title,()=>{
      const ids=[];
      const draw=(label,d,fill,w=0,ink='ink')=>{
        const id=key+ids.length;
        ids.push(pen(id,label,d,fill,w,ink));return id;
      };
      const line=(label,d,w=1.6,ink='ink')=>draw(label,d,null,w,ink);
      const adjust=(label,v,links)=>ids.push(pose(key+'Pose'+ids.length,label,ids.pop(),v,links));
      make(draw,line,adjust);
      return stack(key,title+'を合成',ids);
    });
  }
  const hairBase=part('backHair','後ろ髪',(p,l)=>{
    const silhouettes=[
      'M20 40Q30 16 61 26L70 52L64 80Q43 88 15 73Q22 71 21 66Q10 58 20 40Z',
      'M65 32C42 15 20 26 22 38C6 36 5 53 13 57C3 67 16 83 27 77C29 85 46 83 52 77L63 68Z',
      'M73 35C58 14 22 23 22 41C8 42 11 55 14 57C0 61 7 77 15 75Q10 90 33 85L65 73Z',
      'M25 40C6 32 3 54 13 58C0 67 15 84 25 76C35 87 53 79 59 75L68 33Q47 16 25 40Z'
    ];
    p('髪の外形',silhouettes[s],'hair',2.9);
    l('毛流れ',[
      'M25 47Q20 65 34 69M25 71L31 74',
      'M20 42Q10 48 20 54Q28 56 24 48M19 62Q10 68 21 72Q28 74 26 67',
      'M17 52Q18 45 27 47M19 59Q9 62 14 70Q24 76 24 66M21 80Q32 80 32 70',
      'M14 52Q9 43 20 44M13 65Q23 56 29 68M18 71Q25 73 23 67'
    ][s],2.3,'shine');
  });
  const hairMass=pose('mass','髪の幅',hairBase,{cx:45,cy:50},{sx:'volume'});
  const neck=part('neck','首と襟元',p=>{
    p('首','M39 49L63 55Q56 74 66 77L81 84L54 97L25 81Q44 78 39 49Z','skin',2.6);
    p('顎の影','M40 56L60 66Q49 73 48 80L38 77Z','tan');
  });
  const clothes=part('robe','衣装と金刺繍',(p,l)=>{
    p('上着','M4 98Q4 79 25 76L35 74Q52 92 64 74L78 77Q94 79 96 98Z','cloth',3);
    p('袖の影','M8 96Q13 81 29 80Q20 90 26 96ZM79 80Q89 84 93 96H74Q81 87 79 80Z','velvet');
    l('袖の縁','M12 95Q15 85 24 85Q30 86 25 91Q21 94 21 89M88 95Q85 85 76 85Q70 86 75 91Q79 94 79 89',2.6,'gold');
    if(queen){
      p('立ち襟','M26 97Q34 90 29 75L35 73Q43 85 54 87Q65 83 65 74L72 76L68 97Z','velvet',2);
      l('縁取り','M31 76Q37 86 54 91L67 81',2.6,'gold');
      p('首飾り',Array.from({length:7},(_,i)=>oval(39+i*3.9,76+5*Math.sin(i*Math.PI/6),1.9)).join(''),'#fff8dc',.9);
    }else if(jack){
      let d='M26 75Q48 85 69 74L75 79';
      for(let i=0;i<6;i++)d+='Q'+(71-i*8.5)+' '+(93+3*Math.sin(i*.62))+' '+(66-i*8.5)+' '+(82+4*Math.sin(i*.62));
      p('ひだ襟',d+'Z','#fff7dd',2.4);
      l('組みひも','M37 89L37 97M44 90V97M60 89V97',2.7,'gold');
    }else{
      p('毛皮の襟','M22 76L34 68L53 95L69 69L81 78Q72 85 69 97H31Q30 85 22 76Z','#fff9e6',2.3);
      p('毛皮の斑点','M30 78L35 79L34 83ZM36 88L40 90L38 94ZM69 81L75 78L71 85ZM64 94L66 88L69 90Z','ink');
    }
    p('留め金','M53 85L60 91L53 98L46 91Z','gold',1.6);
    p('宝石','M53 88L56 91L53 95L50 91Z','cloth');
  });

  const face=part('face','顔と表情',(p,l,adjust)=>{
    p('横顔','M33 40Q41 21 68 30Q76 32 76 41L75 46L82 53Q83 55 76 56L75 60Q74 70 68 70Q47 70 39 56Q29 57 30 49Q30 44 35 45Z','skin',2.6);
    p('こめかみの影','M36 44L51 33Q45 49 42 54L49 62Q40 57 39 54Q31 55 32 49Q32 45 36 48Z','tan');
    l('耳の内側','M34 50Q35 47 38 51',1.35);
    p('瞼の影','M53 43Q60 35 71 41Q66 40 56 46Z','tan');
    p('眉',king?'M52 38Q60 34 71 40L69 43L58 40L51 42Z':'M52 41Q60 34 70 40Q59 37 52 41Z',king?'hair':'ink',king?1.6:.9);
    adjust('眉の角度',{cx:62,cy:39},{angle:'gaze'});
    p('白目','M56 46Q63 40 70 45Q68 51 59 48Z','#fffdf4');
    p('瞳',oval(66,46.3,2.8,3.2),'ink');
    p('光点',oval(66.8,45.2,.92),'#ffffff');
    p('目の輪郭',queen?'M51 43L57 44Q64 40 71 45Q63 43 57 47Z':'M54 46Q61 40 71 44L70 45Q62 43 56 47Z','ink',.75);
    if(queen)p('紅','M49 53Q54 50 60 52Q54 55 49 53Z','#ec906d');
    l('鼻先','M73 54L76 55',1.3);
    if(!king){
      if(queen)p('唇','M63 59Q69 60 72 58L75 59Q71 65 63 59Z','#bb1438',.7);
      else l('口元','M63 59Q69 62 75 59',1.8);
    }
  });
  const locks=part('locks','前髪と耳飾り',(p,l)=>{
    if(queen){
      const fringe=[
        'M29 44C20 34 43 20 64 26Q63 34 46 41L42 57L37 43Z',
        'M29 44Q21 29 45 24L68 29C66 37 54 35 51 40C45 47 46 51 41 48L38 42Z',
        'M28 44Q18 17 65 29Q66 37 55 39C42 40 57 51 42 55Q49 47 39 45L36 41Z',
        'M28 42Q32 22 60 24L69 31C54 30 51 42 45 45Q40 50 37 42Z'
      ];
      p('前髪',fringe[s],'hair',2.4);
      l('つや','M32 38Q39 28 51 31M41 38L50 34',2.3,'shine');
      p('イヤリング',oval(35,54,2.6)+'M35 57Q25 69 35 69Q44 69 35 57Z','gold',1.8);
      p('耳元の光',oval(34,64,1.2,2),'#fffadb');
    }else{
      p('もみあげ',king?'M26 35L54 28Q58 36 47 40L45 54L39 46Q32 42 29 47Z':'M25 38Q40 28 60 28Q64 38 48 39C53 46 44 50 42 53Q41 41 32 45Z','hair',2.4);
      l('光の筋','M31 38Q39 33 47 35M37 40L42 38',1.9,'shine');
    }
  });
  let beard;
  if(king){
    const base=part('beard','王のひげ',(p,l)=>{
      const styles=[
        'M40 53Q49 62 60 61L76 60Q85 73 64 89L53 95L54 87L40 90Q28 76 40 53Z',
        'M40 52Q56 63 72 60C86 65 84 79 77 79Q72 93 51 94L55 88Q31 90 33 75Q29 66 40 52Z',
        'M39 52Q58 66 73 61C86 61 83 74 78 75Q82 87 68 86Q61 99 50 90Q35 92 37 81Q24 73 39 52Z',
        'M40 52Q52 63 73 61L78 74Q67 91 61 92L57 86L50 94Q27 83 40 52Z'
      ];
      p('ひげの外形',styles[s],'hair',2.6);
      l('ひげの束',s===2?'M37 69Q47 67 43 79M47 81Q47 88 54 84M67 78Q74 82 74 75M59 90Q64 89 63 84':'M42 67Q37 77 45 81M50 71Q46 77 53 84M70 74Q70 80 62 84',2.2,'shine');
      p('口','M57 65L75 62Q68 73 57 65Z','ink');
      p('巻きひげ','M68 57Q77 54 81 60Q87 64 90 57Q92 70 78 67L68 62Q53 76 43 65Q40 61 44 57Q43 65 53 61Q62 54 68 57Z','hair',2.4);
      l('口ひげの光','M53 65L63 60M76 60L81 63',1.5,'shine');
    });
    beard=pose('beardLength','ひげの丈',base,{cx:58,cy:55},{sy:'length'});
  }
  const head=part('regalia',jack?'羽根帽子':'王冠',(p,l)=>{
    if(jack){
      p('帽子の山','M22 43C1 43 5 23 25 15Q45 6 69 13Q95 18 79 32L32 39Z','cloth',3);
      p('帽子の影','M11 32Q22 17 43 17Q30 21 28 35L18 40Q11 40 11 32Z','velvet');
      l('縫い目','M48 15Q62 15 67 18',2.5,'satin');
      p('つば','M21 36Q46 16 80 26Q84 32 78 33Q57 26 21 44Q16 43 21 36Z','velvet',2.6);
      l('金の縁','M24 38Q52 23 78 29',2,'gold');
      p('羽根','M35 31Q8 24 8 11L14 13L12 6Q23 3 34 10L33 5Q48 10 39 29Z',s===2?'gold':'#fffbed',2.4);
      l('羽軸','M16 12Q33 18 37 30M25 18L24 13M32 22L23 22',1.45);
      p('帽章',oval(38,30,6),'gold',2.4);
      p('色石',oval(38,30,3),'cloth');
    }else{
      const top=queen?[10,4,10,1][s]:[3,5,2,4][s];
      const peak=queen?('M23 17L37 23L42 10L50 18L58 '+top+'L66 18L76 12L75 32Q56 25 30 39Z'):
        ('M20 11L36 21L39 6L50 17L58 '+top+'L69 17L82 8L76 33Q55 25 28 39Z');
      p('冠の山',peak,'gold',2.8);
      p('冠の陰','M25 17L35 24L40 18L45 29L30 35Z','#ec8723');
      l('王冠の帯','M28 33Q49 24 76 28',2.1);
      p('中央の宝石','M58 12L64 20L58 27L52 20Z','cloth',1.8);
      p('きらめき','M58 15L58 21L55 20Z','#fff9d9');
      p('脇石',oval(39,25,2.65)+oval(71,22,2.2),'velvet',1.3);
      if(queen)p('真珠',oval(23,17,2.3)+oval(42,10,2.2)+oval(76,12,2.2),'#fffadc',1.6);
    }
  });
  const hat=pose('headPose','かぶりものの配置',head,{cx:50,cy:31},{angle:'headdress',sy:'height'});
  const portrait=group('assembly','人物の重ね順',()=>stack('bust','人物を合成',[hairMass,neck,clothes,face,locks,beard,hat]));
  const turned=pose('oriented','左右反転',portrait,{cx:50,cy:50},{sx:'turn'});
  return pose('picture','札の中央へ配置',turned,{cx:50,cy:50,dy:18.5,sx:.79,sy:.79});
}
