"use strict";
// Vector box art, using the game's own card and die symbols.
function cover({id,no}){
  const ink='#14283b',cream='#fff9e8',red='#ef483c',blue='#2b71db',yellow='#ffce45',jade='#22b896';
  const palette=['#fa6948','#56c8ed','#198770','#a996f0','#ffb955','#ff7d84','#f9b438','#49c4a5','#ed8c54','#73b5ed','#ef7589','#81c2b6','#f85e56','#7696ed','#ffb84a','#53b5d4','#72bab2','#f6a395'];
  const path=(d,f=ink,w=3,s=ink)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const circle=(x,y,r,f,w=3)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${ink}" stroke-width="${w}" fill="${f}"/>`;
  const rect=(x,y,w,h,r,f,l=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${ink}" stroke-width="${l}"/>`;
  const g=(x,y,deg,scale,body)=>`<g transform="translate(${x} ${y}) rotate(${deg}) scale(${scale})">${body}</g>`;
  const text=(y,str,size,f=ink)=>`<text y="${y}" text-anchor="middle" font-family="Arial, sans-serif" fill="${f}" font-weight="1000" font-size="${size}">${str}</text>`;
  const star=(x,y,r=1)=>g(x,y,0,r,path('M0-14L4-4L12 0L4 4L0 14L-4 4L-12 0L-4-4Z',cream,2));
  const shadow=(x,y,rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="10" fill="${ink}" opacity=".27"/>`;
  function poker(x,y,angle,value,symbol,fg=ink,scale=1){
    return g(x,y,angle,scale,rect(-34,-49,76,108,8,ink)+rect(-38,-54,76,108,8,cream)+
      g(-23,-25,0,1,text(0,value,26,fg))+text(26,symbol,55,fg)+g(25,39,180,1,text(4,value,14,fg)));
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
  let art='';
  switch(id){
    case 'sevens':art=poker(101,96,-24,'7','♠')+poker(214,93,23,'7','♣')+poker(155,79,-4,'7','♥',red,1.17);break;
    case 'hockey':art=path('M-20 155L324 12M40 200L358 68','none',4,'#fff9df')+
       mallet(222,61,.78,red)+wing('M97 39l37 19M100 62l23 11M113 96l22-9')+g(154,81,-15,1,rect(-22,-9,44,25,12,ink)+rect(-20,-9,40,16,10,cream))+mallet(91,133,1.06,blue);break;
    case 'blackjack':art=poker(131,90,-17,'A','♠',ink,1.2)+poker(207,86,14,'K','♦',red,1.16)+
       g(85,118,-22,1,circle(0,4,35,ink)+circle(0,0,35,red)+`<circle r="28" fill="none" stroke-width="8" stroke="white" stroke-dasharray="10 8"/>`+circle(0,0,22,yellow)+text(8,21,24));break;
    case 'memory':art=g(116,83,-16,1,rect(-39,-47,81,116,8,ink)+rect(-43,-59,81,116,8,cream)+rect(-37,-53,69,104,5,blue)+text(18,'?',61,cream))+poker(200,90,16,'8','♦',red,1.1);break;
    case 'volley':art=circle(232,73,51,'#fff7ae',0)+path('M0 136Q60 111 132 140T320 124V190H0',jade,0)+
      g(128,110,-15,1,circle(0,0,60,blue,5)+circle(7,12,46,cream,0)+circle(31,3,7,ink)+circle(50,17,11,yellow)+rect(-58,-36,116,14,5,red)+circle(-51,9,14,blue))+
      g(210,58,25,1,circle(0,0,34,yellow,4)+path('M-32 0Q-6-17 28 19Q-6 7-24 24Z',cream,2)+path('M-10-7Q8-20 0-33','none',4));break;
    case 'yacht':art=dice(91,106,-20,5,.96)+dice(151,60,6,1,1.14)+dice(219,108,24,6,1.12);break;
    case 'koi':art=[0,8,28].map((c,i)=>g(100+i*58,i===1?78:93,(i-1)*17,1,rect(-39,-59,85,129,3,ink)+rect(-42,-63,84,126,3,cream,5)+g(-39,-60,0,1,hanaArt[c].replace('<svg ','<svg width="78" height="120" ')))).join('');break;
    case 'bridge':art=poker(94,95,-18,'5','♥',red)+poker(152,84,-3,'6','♥',red)+poker(213,88,14,'7','♥',red);break;
    case 'hasami':art=board+piece(88,108,-17,.89,'歩')+piece(227,95,17,.89,'歩')+piece(157,70,174,1.06,'と');break;
    case 'oldmaid':art=g(159,86,10,1.1,rect(-44,-58,98,132,9,ink)+rect(-50,-66,98,132,9,cream)+path('M-29-6L-44-44L-13-34L0-58L12-34L42-44L28-6Z',red)+circle(0,2,32,yellow)+circle(-13,-3,3,ink)+circle(13,-3,3,ink)+path('M-17 8Q0 31 17 8Z',cream)+text(55,'JOKER',19));break;
    case 'pageone':art=poker(115,91,-17,'A','♣',ink,1.2)+poker(184,92,16,'A','♦',red,1.1)+g(229,63,13,1,path('M-32-29H32V19H-4L-21 35V19H-32Z',yellow,4)+text(11,'1!',38));break;
    case 'sumo':art=shadow(155,138,125)+tofu(104,95,11,1.03,1)+tofu(212,95,-11,1.03,1)+path('M143 55l-12-35 22 17 8-27 9 27 21-17-13 35',yellow);break;
    case 'pro-wrestling':art=path('M0 91H320M0 116H320M0 142H320','none',6,cream)+tofu(122,105,-26,1.07)+tofu(191,65,34,1.05,1);break;
    case 'chinchiro':art=path('M45 81Q160 41 275 81Q251 154 160 160Q68 152 45 81Z',cream,4)+path('M45 81Q160 45 275 81Q160 134 45 81Z',blue,4)+dice(112,77,-24,1,.88)+dice(205,81,24,4,.9)+tofu(162,63,5,.85);break;
    case 'bowling':art=[0,1,2].map(i=>g(167+i*34,i%2?80:95,i*9-3,.95,path('M-13-40Q-13-64 0-62Q15-60 13-40Q8-16 18 8Q30 27 18 48H-18Q-30 27-18 8Q-8-14-13-40Z',cream)+rect(-11,-25,22,11,1,red,2))).join('')+tofu(112,106,-21,1.05,1);break;
    case 'nabe':art=circle(218,81,37,cream)+circle(223,81,21,yellow)+tofu(113,76,13,.99)+tofu(173,78,-14,.85)+path('M42 93H278Q268 160 160 160Q50 160 42 93Z',red,4)+rect(34,92,252,16,7,'#b33429')+circle(160,129,11,cream);break;
    case 'shogi':art=board+piece(197,79,13,1.15,'王')+tofu(122,105,-13,1.05);break;
    case 'lab':art=shadow(153,150,85)+tofu(153,99,-9,1.14)+path('M112 100L261 0M183 110L282 0','none',10,ink)+path('M112 100L261 0M183 110L282 0','none',5,'#ffde90');break;
  }
  return svg(`<defs><pattern id="dots${no}" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill="#12263d" opacity=".2"/></pattern></defs>
    ${rect(0,0,320,180,0,palette[+no-1],0)}
    <circle cx="152" cy="95" r="121" fill="white" opacity=".13"/>
    <path d="M0 145L320 36V180H0Z" fill="url(#dots${no})"/>
    ${[2,3,6,8,10,11,13,15].includes(+no)?stripes:''}${art}${star(57,58,.86)}${star(266,127,.77)}${star(250,40,.48)}`,'0 0 320 180','boxart');
}
