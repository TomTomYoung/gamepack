"use strict";
const sugorokuArt=(()=>{
  const ink='#193346',white='#fffbe9',gold='#ffce48',coral='#ff6855',blue='#4294e6',green='#34bf8f',violet='#ab86eb';
  const paint=[coral,blue,green,violet];
  function path(d,f='none',s=ink,w=3){
    return '<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
  }
  function box(x,y,w,h,r,f,s=ink,t=3){
    return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+t+'"/>';
  }
  function dot(x,y,r,f,s='none',w=3){
    return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
  }
  function group(x,y,size,body,angle=0){
    return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+size+')">'+body+'</g>';
  }
  function label(y,txt,size,col=ink){
    return '<text x="0" y="'+y+'" fill="'+col+'" font-weight="900" font-size="'+size+'" text-anchor="middle">'+txt+'</text>';
  }
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const shine=path('M0-12Q1-2 9 0Q1 2 0 12Q-1 2-9 0Q-1-2 0-12',white,'none');
  const star=path('M0-20L6-7L20-5L10 5L13 19L0 12L-13 19L-10 5L-20-5L-6-7Z',gold);
  const heart=path('M0 19C-42-8-14-28 0-12C14-28 42-8 0 19Z','#f85361');
  const coin=dot(0,0,20,'#ffb335',ink)+dot(0,0,15,'#ffe978','#e99422',2)+label(9,'¥',25,'#a35213');
  const chest=box(-27,-17,54,36,6,'#cd6233')+box(-28,-21,56,17,6,'#f99539')+
    box(-21,-20,7,38,1,gold)+box(14,-20,7,38,1,gold)+box(-28,-7,56,7,1,gold)+box(-6,-9,12,16,3,gold)+dot(0,-2,2.5,ink);
  const house=box(-18,-4,36,26,1,white)+path('M-24-2L0-24L24-2Z',coral)+box(-6,6,12,16,0,'#63b8dc');
  const flag=path('M-12 22V-23M-12-21H16L7-10L16 1H-12',coral);
  const marks={'技':star,'縁':heart,'臨':coin,'支':group(0,0,.79,coin)+path('M10 10H28','none',coral,7),
    '？':label(14,'?',42),'住まい':house,'暮らし':heart,'夢':star,'ゴール':flag};
  // Four animal pieces. The silhouettes remain distinct if the colours look alike.
  function face(i){
    const c=paint[i];
    const ears=[
      path('M-24-5L-25-28L-6-16M24-5L25-28L6-16',c),
      dot(-17,-16,10,c,ink)+dot(17,-16,10,c,ink)+dot(-17,-16,5,white)+dot(17,-16,5,white),
      dot(-14,-15,12,c,ink)+dot(14,-15,12,c,ink),
      box(-20,-32,13,31,7,c)+box(7,-32,13,31,7,c)
    ];
    const eyes=repeat(2,j=>group(j?10:-10,i===2?-8:0,1,dot(0,0,i===2?8:4.1,i===2?white:ink)+dot(0,0,i===2?4.5:3,ink)+dot(1.25,-1.5,1.45,'white')));
    return '<svg viewBox="-33 -34 66 68" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+
      '<ellipse cy="25" rx="25" ry="6" fill="#172637" opacity=".24"/>'+ears[i]+
      box(-26,-18,52,44,21,c)+path('M-22 8Q-12 2 0 6Q12 2 22 8Q21 23 0 23Q-21 23-22 8',white,'none')+
      eyes+dot(-17,7,3.1,'#ffaaa0')+dot(17,7,3.1,'#ffaaa0')+
      (i===0?path('M-5 10Q-3 15 0 10Q3 15 5 10M-2 7H2','none',ink,2.5):path('M-6 9Q0 16 6 9'))+'</svg>';
  }
  const cloud=path('M0 0Q-1-14 15-14Q24-40 48-24Q67-36 76-14Q94-15 97 0Z','#fffce8','none');
  const palm=path('M-5 0Q6-20 0-43H6Q16-24 5 0Z','#e5994f')+
    path('M3-43Q-24-61-35-29Q-22-42-8-37Q-25-26-14-8Q-7-29 3-35Q15-30 20-12Q29-28 13-40Q27-39 37-29Q34-58 8-46Q21-61 15-69Q0-64 3-48Q-5-66-19-61Q-19-51 3-43Z','#38be7e')+dot(3,-38,5,'#db8345',ink,2);
  const tree=box(-3,-19,6,22,1,'#d5804d')+path('M-15-25Q-13-47 0-52Q14-49 16-22C26-3-25-3-15-25Z','#359b69')+dot(-5,-32,6,'#8ed659');
  const boat=path('M-46 0H46L31 16H-28Z',coral)+path('M-3 0V-69M-3-65L-26-59L-3-52',gold)+
    path('M-10-49L-10-6H-40Z',white)+path('M4-56Q34-32 37-7H4Z',white)+path('M-45 22H27M31 20H47','none','#f4fff2',4);
  const tower=path('M-15 0L-9-60H9L15 0Z',white)+path('M-11-46L10-53L11-38L-12-31ZM-13-19L13-27L14-13L-14-5Z',coral,'none')+
    box(-13,-75,26,19,2,gold)+path('M-18-74L0-88L18-74Z',coral)+path('M-19-56H19M0-74V-56');
  const sun=dot(0,0,66,'#fff7ba44')+dot(0,0,48,'#fff3b373')+dot(0,0,37,'#fff9c9');
  function scene(life){
    const grad=(id,a,b)=>'<linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
    let out='<defs>'+grad('tripSky',...(life?['#fc8e79','#ffe8a4']:['#4dc7ee','#b2f3f3']))+
      grad('tripSea','#43cbd8','#168bb4')+grad('tripLand',...(life?['#b6de78','#66c194']:['#ffe4a0','#f9c574']))+'</defs>'+
      box(0,0,840,640,0,'url(#tripSea)','none')+box(0,0,840,117,0,'url(#tripSky)','none')+
      group(life?608:202,68,1,sun)+group(46,51,1.17,cloud)+group(645,44,.94,cloud)+group(286,32,.68,cloud)+group(488,59,.65,cloud);
    if(life){
      out+=path('M0 107Q66 12 151 70Q231 0 327 83Q448 13 534 84Q639 39 732 85Q812 38 840 68V148H0Z','#bd8581','none')+
        repeat(24,i=>{const h=30+i*37%47;return group(i*36,109-h,1,box(0,0,37,h,2,i%2?'#765f79':'#956977','none')+repeat(6,j=>box(5+j%3*10,6+Math.floor(j/3)*11,5,6,1,(j+i)%3?'#ffd48c':'#654f6c','none')))})+
        group(194,106,1,box(-9,-81,18,81,1,'#5f536d','none')+path('M-18-71H18V-59H-18ZM0-72V-98','#f7a571','#5f536d',4))+
        path('M0 103Q130 76 252 97T530 101T854 86V190H0Z','#489775','none')+
        repeat(8,i=>group([16,70,135,233,455,531,726,812][i],112,i%2?.76:.92,tree))+
        group(358,55,.88,path('M-13 0L-8 21H8L13 0','#ffe7b5')+box(-8,20,16,10,2,'#bb6346')+
          path('M-13 6C-60-52 60-52 13 6Z',coral)+path('M-4 6Q-17-24 0-31Q17-24 4 6Z',white,'none'))+
        group(757,86,1.28,house)+group(775,103,.96,house);
    }else{
      out+=path('M0 95Q57 66 99 78L169 96M425 96Q487 48 531 72L570 96M676 94Q745 41 795 69L872 94','#52aaa0','none')+
        group(744,92,.91,tower)+group(698,93,.61,palm)+group(380,83,.86,boat)+
        path('M229 48q10-3 16 5q5-10 16-10M258 64q8-3 13 4q5-8 12-8M566 30q8-3 14 5q7-9 14-8')+
        repeat(46,i=>group((i*181)%852,106+(i*211)%536,.6+(i%6)/12,path('M-23 0H22M-9 7H3','none','#89e6ec',3)));
    }
    const coast='M91 94Q234 66 342 108Q435 75 535 99Q720 68 790 118Q840 175 793 249Q757 310 814 365Q870 428 797 502Q858 566 783 629Q637 676 488 618Q397 591 318 623Q72 683 43 585Q16 536 55 464Q-23 427 38 352Q79 305 36 256Q-27 172 91 94Z';
    out+=group(0,9,1,path(coast,life?'#4e886d':'#46cdd7',life?'#b2f0cc':'#c6ffff',13))+
      path(coast,'url(#tripLand)',life?'#ffe6a4':'#fff2c2',10);
    out+=repeat(60,i=>group(65+i*197%704,122+i*103%480,.7+(i%5)*.1,life?path('M-4-5L-2 0M3-6L2 0','none','#48985f',3):
      dot(0,0,2.8,'#e1a959')+dot(7,-3,2,'#eca95b')));
    for(const [x,y,z] of [[43,164,.85],[18,181,.6],[800,310,.94],[823,310,.58],[41,448,.92],[65,492,.58],[781,622,.71],[815,593,.99]]){
      out+=group(x,y,z,life?tree:palm);
    }
    if(life){
      out+=group(24,334,.76,house)+group(794,194,.74,house)+group(42,615,.94,house)+group(803,429,.83,house);
    }else{
      out+=group(26,316,.52,boat,-10)+group(810,475,.54,boat,9)+group(40,596,.83,chest,-15)+
        group(795,195,.9,dot(0,0,28,'#fff5c4',ink,2)+path('M-20 0H20M0-21V21')+path('M-6 0L0-23L6 0Z',coral)+path('M-6 0L0 23L6 0Z',white),15);
    }
    return out+repeat(10,i=>group((i*109+8)%840,125+i*209%510,.48+(i%3)*.2,shine));
  }
  const pos=n=>{const row=Math.floor(n/6);return [102+127*(row%2?5-n%6:n%6),565-row*105]};
  function faceInfo(life,n){
    const r=sugorokuRules;
    if(n===0)return [gold,'スタート',''];
    if(n===r.goal)return [gold,'ゴール',life?flag:chest];
    if(life){
      const k=r.tiles[n];
      return [r.gates[n]?'#ffbf44':({'技':'#ffe699','縁':'#ffc2c1','臨':'#fdf3c3','支':'#c4d9f7','？':'#d8c2ff'})[k],r.gates[n]||'',marks[k]];
    }
    const t=r.race[n]?.[1];
    if(!t)return [white,n,''];
    if(typeof t==='number')return [t>0?'#88e4ac':'#ffab95',t>0?'+'+t:'−'+(-t),''];
    return ({again:['#ffe278','再', ''],rest:['#b3d7fa','休',''],fork:['#d5b7fd','?', '']})[t];
  }
  function board(life){
    let art=scene(life),d='';
    for(let i=0;i<=29;i++)d+=(i?'L':'M')+pos(i).join(' ');
    art+=path(d,'none',life?'#68915c':'#db9656',41)+path(d,'none',life?'#f3d795':'#fff3ca',34);
    for(let i=0;i<29;i++){
      const [x,y]=pos(i),[a,b]=pos(i+1);
      art+=group((x+a)/2,(y+b)/2,1,path('M-4-7L4 0L-4 7','none',life?'#96663f':'#bc7a40',5),a===x?-90:a<x?180:0);
    }
    for(let i=0;i<=29;i++){
      const [fill,caption,mark]=faceInfo(life,i),[x,y]=pos(i),r=life?19:40;
      const body=box(-41,-36,82,81,r,'#734833',ink,3.5)+box(-41,-41,82,81,r,fill,ink,3.5)+
        box(-35,-35,70,69,r-5,'none','#ffffff99',3);
      let design='';
      if(!i)design+=label(-3,'出発',25)+path('M-14 13H14M6 6L14 13L6 20','none',ink,4);
      else if(mark&&caption)design+=group(0,-11,i===29?.85:.77,mark)+label(26,caption,20);
      else if(mark)design+=group(4,3,1.09,mark);
      else design+=label(12,caption,caption==='休'||caption==='再'?30:36);
      if(i&&i!==29&&caption!==i)design+=group(-31,-30,1,box(-15,-12,30,24,9,ink,ink,2)+label(7,i,19,'white'));
      art+='<g data-tile="'+i+'">'+group(x,y,1,body+design)+'</g>';
    }
    return '<svg class="trip-map" viewBox="0 0 840 640" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art+'</svg>';
  }
  return {board,pos,face,paint};
})();
