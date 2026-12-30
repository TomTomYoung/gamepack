"use strict";
// Vector box art, using the game's own card and die symbols.
function cover({id,no,color}){
  const ink='#14283b',cream='#fff9e8',red='#ef483c',blue='#2b71db',yellow='#ffce45',jade='#22b896';
  const path=(d,f=ink,w=3,s=ink)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const circle=(x,y,r,f,w=3)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${ink}" stroke-width="${w}" fill="${f}"/>`;
  const rect=(x,y,w,h,r,f,l=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${ink}" stroke-width="${l}"/>`;
  const g=(x,y,deg,scale,body)=>`<g transform="translate(${x} ${y}) rotate(${deg}) scale(${scale})">${body}</g>`;
  const text=(y,str,size,f=ink)=>`<text y="${y}" text-anchor="middle" font-family="Arial, sans-serif" fill="${f}" font-weight="1000" font-size="${size}">${str}</text>`;
  const star=(x,y,r=1)=>g(x,y,0,r,path('M0-14L4-4L12 0L4 4L0 14L-4 4L-12 0L-4-4Z',cream,2));
  const shadow=(x,y,rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="10" fill="${ink}" opacity=".27"/>`;
  let usesDeck=false;
  function poker(x,y,angle,value,symbol,scale=1){
    usesDeck=true;
    const id=value==='JK'?52:suits.indexOf(symbol)*13+ranks.indexOf(value);
    return g(x,y,angle,scale,rect(-34,-49,76,108,8,ink)+rect(-38,-54,76,108,8,'#ffffff')+
      '<svg x="-38" y="-52" width="76" height="104.12">'+freecellDeck.face(id)+'</svg>');
  }
  function artPawn(i){
    return sugorokuArt.face(i).replace('<svg ','<svg x="-38" y="-40" width="76" height="80" ');
  }
  function dice(x,y,r,n,size=1){
    return g(x,y,r,size,rect(-29,-23,65,64,12,ink)+rect(-33,-34,65,64,12,cream)+g(-30,-32,0,1,dieFace(n).replace('<svg ','<svg width="60" height="60" ')));
  }
  function piece(x,y,r,s,name){
    const d='M0-55L40-36L47 50H-47L-40-36Z';
    return g(x,y,r,s,g(4,7,0,1,path(d))+path(d,'#ffdb81',4)+path('M0-46L34-31L40 43H-40L-34-31Z','none',1)+text(26,name,60,name==='と'?red:ink));
  }
  function mallet(x,y,r,col){
    return g(x,y,0,r,shadow(8,22,60)+`<ellipse cy="8" rx="52" ry="31" fill="${ink}"/> <ellipse rx="52" ry="31" fill="${col}" stroke="${ink}" stroke-width="4"/><ellipse rx="42" ry="22" fill="none" stroke="white" stroke-width="3"/>`+rect(-19,-38,38,46,13,col,4)+path('M-12-23v14','none',4,cream));
  }
  function tofu(x,y,d,k,face=0){
    return g(x,y,d,k,path('M-41-27L-16-45L42-39L49 19L27 43L-37 36Z','#efcf99',4)+
      path('M-41-27L19-20L27 43L-37 36Z',cream,3)+path('M-41-27L-16-45L42-39L19-20Z','#fff',3)+
      path('M-30-33L28-26M-23-39L35-32','none',2,'#e7cfad')+
      circle(-21,6,3.5,ink,1)+circle(6,9,3.5,ink,1)+path(face?'M-13 20q6-9 12 0':'M-13 16q6 9 12 0','none',3)+
      (face?path('M-30-4l13 6M1 2l12-5','none',3):'')+circle(-28,15,4,'#ffa48a',0)+circle(14,19,4,'#ffa48a',0));
  }
  const wing=(d)=>path(d,'none',4,cream);
  const stripes=range(8).map(i=>path(`M${i*55-140} 190l150 -210`,'none',2,'#ffffff58')).join('');
  const board=range(8).map(i=>path(`M${i*54} 0l-36 180M0 ${25*i}h340`,'none',2,'#14283b52')).join('');
  function disc(x,y,r,white){
    const f=white?cream:ink;
    return g(x,y,0,r/32,circle(0,5,32,ink,3)+circle(0,0,32,f,3)+
      path('M-22 -7Q-18 -20 -6 -22','none',5,white?'#ead9ba':'#566e82'));
  }
  const smallGrid=range(8).map(i=>path(`M${i*46} 0V180M0 ${i*46}H320`,'none',2,'#14283b80')).join('');
  function web(){
    return range(8).map(i=>g(158,95,45*i,1,path('M0 0V-205M0-50Q17-35 35-35M0-88Q25-61 62-62M0-130Q45-90 92-92','none',2,'#fffaeaa8'))).join('');
  }
  let art='';
  switch(id){
    case 'freecell':
      art=range(4).map(i=>rect(42+62*i,34,49,72,7,'#124e52',2)+g(66+62*i,83,0,1,text(0,'♠♥♦♣'[i],36,'#78c1ac'))).join('')+
        poker(135,101,-21,'A','♠',1.05)+poker(192,88,14,'A','♥',1.12)+
        g(74,118,-12,.78,circle(0,0,19,yellow)+path('M-7 0H7M0-7V7','none',4));break;
    case 'klondike':
      art=g(84,96,-14,1,rect(-33,-48,70,100,8,ink)+rect(-36,-53,70,100,7,cream)+rect(-30,-47,58,88,5,blue)+
        path('M-23 -4L0 -31L23 -4L0 23Z',cream))+poker(162,67,6,'K','♠',.9)+
        poker(178,90,6,'Q','♥',.9)+poker(196,114,6,'J','♣',.9);break;
    case 'spider':
      art=web()+poker(118,95,-14,'K','♠')+poker(184,87,13,'Q','♠')+
        g(216,109,9,1.06,range(4).map(i=>path(`M-14 ${-12+i*8}l-15 ${-10+6*i}l-12 ${-8+7*i}M14 ${-12+i*8}l15 ${-10+6*i}l12 ${-8+7*i}`,'none',5)).join('')+
        circle(0,-12,21,ink)+circle(0,9,18,ink)+circle(-7,7,5,cream,0)+circle(7,7,5,cream,0)+circle(-7,8,2,ink,0)+circle(7,8,2,ink,0));break;
    case 'hearts':
      art=poker(119,86,-15,'Q','♠',1.05)+poker(194,89,14,'A','♥',1.1)+
        g(152,126,-8,.67,path('M0 46C-9 36-53 8-51-15C-49-45-14-49 0-26C17-49 53-45 51-15C51 9 10 37 0 46Z',red,5)+text(6,'+1',30,cream));break;
    case 'reversi':
      art=smallGrid+disc(121,58,32,false)+disc(191,58,32,true)+disc(121,127,32,true)+disc(191,127,32,false)+
        path('M218 19Q256 39 244 87L256 84L231 105L219 75L230 81Q240 49 218 19Z',yellow);break;
    case 'daifugo':
      art=poker(109,102,-22,'2','♠',.95)+poker(204,101,21,'2','♦',.95)+
        g(156,85,-6,1.05,path('M-52-28L-24-8L0-46L24-8L52-28L39 26H-39Z',yellow,4)+
        path('M-40 12H40L39 26H-39Z','#efa33c')+path('M0-15L10-3L0 8L-10-3Z',red)+
        circle(-52,-28,6,cream)+circle(0,-46,7,cream)+circle(52,-28,6,cream)+rect(-43,21,86,12,5,yellow))+
        star(71,120,.65)+star(225,51,.74);break;
    case 'gomoku':
      art=smallGrid+disc(138,46,19,true)+disc(92,138,19,true)+disc(184,46,19,true)+disc(230,138,19,true)+
        range(5).map(i=>disc(46+46*i,92,18,false)).join('')+path('M46 92L230 92','none',4,yellow);break;
    case 'sevens':art=poker(101,96,-24,'7','♠')+poker(214,93,23,'7','♣')+poker(155,79,-4,'7','♥',1.17);break;
    case 'hockey':art=path('M-20 155L324 12M40 200L358 68','none',4,'#fff9df')+
       mallet(222,61,.78,red)+wing('M97 39l37 19M100 62l23 11M113 96l22-9')+g(154,81,-15,1,rect(-22,-9,44,25,12,ink)+rect(-20,-9,40,16,10,cream))+mallet(91,133,1.06,blue);break;
    case 'blackjack':art=poker(131,90,-17,'A','♠',1.2)+poker(207,86,14,'K','♦',1.16)+
       g(85,118,-22,1,circle(0,4,35,ink)+circle(0,0,35,red)+`<circle r="28" fill="none" stroke-width="8" stroke="white" stroke-dasharray="10 8"/>`+circle(0,0,22,yellow)+text(8,21,24));break;
    case 'memory':art=g(116,83,-16,1,rect(-39,-47,81,116,8,ink)+rect(-43,-59,81,116,8,cream)+rect(-37,-53,69,104,5,blue)+text(18,'?',61,cream))+poker(200,90,16,'8','♦',1.1);break;
    case 'volley':art=circle(232,73,51,'#fff7ae',0)+path('M0 136Q60 111 132 140T320 124V190H0',jade,0)+
      g(128,110,-15,1,circle(0,0,60,blue,5)+circle(7,12,46,cream,0)+circle(31,3,7,ink)+circle(50,17,11,yellow)+rect(-58,-36,116,14,5,red)+circle(-51,9,14,blue))+
      g(210,58,25,1,circle(0,0,34,yellow,4)+path('M-32 0Q-6-17 28 19Q-6 7-24 24Z',cream,2)+path('M-10-7Q8-20 0-33','none',4));break;
    case 'sugoroku':
      art=path('M-6 132Q50 153 120 116T237 91Q289 94 341 32','none',40,ink)+
        path('M-6 132Q50 153 120 116T237 91Q289 94 341 32','none',33,cream)+
        g(213,91,13,1.08,rect(-44,-31,88,62,9,'#de7441',4)+rect(-45,-34,90,30,9,'#fc9940',4)+
          rect(-33,-34,11,65,2,yellow)+rect(23,-34,11,65,2,yellow)+rect(-45,-10,90,12,3,yellow)+
          rect(-10,-11,20,25,4,yellow)+circle(0,-1,4,ink,1))+
        dice(102,76,-17,4,1.13)+g(146,124,10,.79,artPawn(0));break;
    case 'life':
      art=circle(198,81,71,'#fff5ac',0)+path('M-8 142Q83 91 165 115T334 124V190H-8Z',jade,3)+
        g(192,87,6,1,rect(-43,-21,86,61,3,cream,4)+rect(20,-53,15,34,2,red)+path('M-55-16L0-61L55-16Z',red,4)+
          rect(-11,6,22,34,2,yellow)+rect(-34,-3,15,19,1,blue)+rect(20,-3,15,19,1,blue))+
        g(97,61,-14,1.4,path('M0 19C-42-8-14-28 0-12C14-28 42-8 0 19Z',red))+
        g(108,115,-8,1.03,artPawn(1))+dice(211,134,16,3,.72);break;
    case 'yacht':art=dice(91,106,-20,5,.96)+dice(151,60,6,1,1.14)+dice(219,108,24,6,1.12);break;
    case 'koi':art=[0,8,28].map((c,i)=>g(100+i*58,i===1?78:93,(i-1)*17,1,rect(-39,-59,85,129,3,ink)+rect(-42,-63,84,126,3,cream,5)+g(-39,-60,0,1,hanaArt[c].replace('<svg ','<svg width="78" height="120" ')))).join('');break;
    case 'bridge':art=poker(94,95,-18,'5','♥')+poker(152,84,-3,'6','♥')+poker(213,88,14,'7','♥');break;
    case 'hasami':art=board+piece(88,108,-17,.89,'歩')+piece(227,95,17,.89,'歩')+piece(157,70,174,1.06,'と');break;
    case 'oldmaid':art=poker(159,87,10,'JK','',1.36);break;
    case 'pageone':art=poker(115,91,-17,'A','♣',1.2)+poker(184,92,16,'A','♦',1.1)+g(229,63,13,1,path('M-32-29H32V19H-4L-21 35V19H-32Z',yellow,4)+text(11,'1!',38));break;
    case 'sumo':art=shadow(155,138,125)+tofu(104,95,11,1.03,1)+tofu(212,95,-11,1.03,1)+path('M143 55l-12-35 22 17 8-27 9 27 21-17-13 35',yellow);break;
    case 'pro-wrestling':art=path('M0 91H320M0 116H320M0 142H320','none',6,cream)+tofu(122,105,-26,1.07)+tofu(191,65,34,1.05,1);break;
    case 'chinchiro':art=path('M45 81Q160 41 275 81Q251 154 160 160Q68 152 45 81Z',cream,4)+path('M45 81Q160 45 275 81Q160 134 45 81Z',blue,4)+dice(112,77,-24,1,.88)+dice(205,81,24,4,.9)+tofu(162,63,5,.85);break;
    case 'bowling-3d':
      art=path('M34 154L144 38H255L304 154Z','#f5cc8c',3)+
        [0,1,2].map(i=>g(169+i*36,77+i*5,i*16-19,.8,path('M-12-34Q-20-64 0-62Q21-64 12-34Q9-16 20 10Q26 28 13 44H-13Q-26 28-20 10Q-9-16-12-34Z',cream)+rect(-11,-25,22,10,1,red,2))).join('')+
        g(111,109,-27,1,path('M-53 0C-53-47 2-57 46-26C75-5 60 30 10 42C-26 52-53 34-53 0Z',cream,4)+circle(-9,1,25,'#ff931d',2)+circle(-16,-8,6,cream,0))+
        star(55,64,.87)+star(248,131,.8)+g(272,53,8,1,text(0,'3D',29));break;
    case 'bowling':art=[0,1,2].map(i=>g(167+i*34,i%2?80:95,i*9-3,.95,path('M-13-40Q-13-64 0-62Q15-60 13-40Q8-16 18 8Q30 27 18 48H-18Q-30 27-18 8Q-8-14-13-40Z',cream)+rect(-11,-25,22,11,1,red,2))).join('')+tofu(112,106,-21,1.05,1);break;
    case 'nabe':art=circle(218,81,37,cream)+circle(223,81,21,yellow)+tofu(113,76,13,.99)+tofu(173,78,-14,.85)+path('M42 93H278Q268 160 160 160Q50 160 42 93Z',red,4)+rect(34,92,252,16,7,'#b33429')+circle(160,129,11,cream);break;
    case 'shogi':art=board+piece(197,79,13,1.15,'王')+tofu(122,105,-13,1.05);break;
    case 'lab':art=shadow(153,150,85)+tofu(153,99,-9,1.14)+path('M112 100L261 0M183 110L282 0','none',10,ink)+path('M112 100L261 0M183 110L282 0','none',5,'#ffde90');break;
  }
  const stars=star(57,58,.86)+star(266,127,.77)+star(250,40,.48);
  return svg(`<defs><pattern id="dots${no}" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill="#12263d" opacity=".2"/></pattern></defs>
    ${rect(0,0,320,180,0,color,0)}
    <circle cx="152" cy="95" r="121" fill="white" opacity=".13"/>
    <path d="M0 145L320 36V180H0Z" fill="url(#dots${no})"/>
    ${['hockey','sumo','yacht','spider','koi','bowling','hasami','nabe'].includes(id)?stripes:''}${usesDeck?stars+art:art+stars}`,'0 0 320 180','boxart');
}
