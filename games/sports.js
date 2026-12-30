"use strict";
function sports(volley){
  const W=900,H=480,r=volley?18:15,R=volley?40:38,floor=445;
  const a={x:170,y:240},b={x:730,y:240},p={};
  let canvas,ctx,raf,live=false,paused=false,serve=0,wait=0,age=0,still=0,aim=null,previous=0,acc=0,clock=0;
  let held=new Set(),points=[0,0],trail=[],lastHit=null,touches=0,aiThink=0;
  const label=volley?'ジャンプして相手のコートに落とそう':'パックを右のゴールへ打ち込もう';
  function reset(){
    for(const m of [a,b])Object.assign(m,{x:m===a?162:738,y:volley?floor-R:240,vx:0,vy:0});
    Object.assign(p,{x:volley?serve?730:170:serve?580:320,y:volley?175:240,vx:(serve?-1:1)*(volley?75:0),vy:0});
    aim=null;age=0;still=0;trail=[];lastHit=null;touches=0;aiThink=0;
  }
  function begin(){
    window.gpMusic?.pause(false);
    live=true;paused=false;$('#start').hidden=true;$('#pause').hidden=false;
    $('#pause').textContent='一時停止';$('#sportmsg').textContent=label;
  }
  function pause(){
    if(!live)return;
    window.gpMusic?.pause(true);
    live=false;paused=true;held.clear();aim=null;
    $('#pause').hidden=true;$('#start').hidden=false;$('#start').textContent='再開する';
    $('#sportmsg').textContent='一時停止中';
  }
  function goal(winner,why=''){
    points[winner]++;serve=winner;wait=1.18;
    $('#sportmsg').textContent=why+players[winner]+' に1点！';
    $('#points').textContent=points.join('  :  ');beep(winner?160:960,.28);
    if(points[winner]>=5){
      live=false;$('#pause').hidden=true;
      finish(players[winner]+' の勝ち',why+points.join(' 対 ')+' で試合終了',winner===0);
    }
  }
  function jump(m){
    if(m.y>=floor-R-.1){m.vy=-690;beep(330,.11,'triangle')}
  }
  function key(e){
    if(e.type==='keyup')held.delete(e.code);
    if(game?.ended||dialog.open||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space','KeyP'].includes(e.code))return;
    if(e.target.matches('button')&&e.code==='Space'&&!live)return;
    e.preventDefault();
    if(e.type==='keyup')return;
    if(e.repeat)return;
    if(e.code==='KeyP'){if(live)pause();else begin();return}
    if(!live){if(e.code==='Space')begin();return}
    held.add(e.code);aim=null;
    if(volley&&['Space','ArrowUp','KeyW'].includes(e.code))jump(a);
  }
  function pointer(e){
    const box=canvas.getBoundingClientRect();
    if(!live||e.pointerType==='touch'&&!e.buttons)return;
    if(e.type==='pointerdown')canvas.setPointerCapture(e.pointerId);
    aim={x:(e.clientX-box.left)*W/box.width,y:(e.clientY-box.top)*H/box.height};
    if(volley&&e.type==='pointerdown'&&aim.y<285)jump(a);
  }
  const hide=()=>{if(document.hidden)pause()};
  const down=(...keys)=>keys.some(k=>held.has(k))?1:0;
  function approach(m,x,y,speed,dt){
    const oldX=m.x,oldY=m.y;
    const f=Math.min(1,speed*dt/Math.max(.01,Math.hypot(x-m.x,y-m.y)));
    const lo=m===a?R+8:450+R+5,hi=m===a?450-R-5:W-R-8;
    m.x=clamp(m.x+(x-m.x)*f,lo,hi);
    if(!volley)m.y=clamp(m.y+(y-m.y)*f,R+8,H-R-8);
    m.vx=(m.x-oldX)/dt;if(!volley)m.vy=(m.y-oldY)/dt;
  }
  function bounce(m){
    let dx=p.x-m.x,dy=p.y-m.y;
    const dist=Math.hypot(dx,dy);
    if(dist>=r+R)return;
    if(!dist){dx=m===a?1:-1;dy=0}else{dx/=dist;dy/=dist}
    p.x=m.x+dx*(r+R+.1);p.y=m.y+dy*(r+R+.1);
    const vn=(p.vx-m.vx)*dx+(p.vy-m.vy)*dy;
    if(vn>=0)return;
    if(volley){
      if(lastHit!==m)touches=0;
      lastHit=m;touches++;
      const toward=m===a?1:-1;
      p.vy=-clamp(695+Math.max(0,-m.vy)*.18+dy*34,590,790);
      p.vx=clamp(dx*450+m.vx*.34+toward*210,-625,625);
      if(dy<-.72&&Math.abs(p.vx)<235)p.vx=toward*310;
      if(touches>=4){goal(m===a?1:0,'4回触れました。');return}
    }else{
      p.vx-=1.85*vn*dx;p.vy-=1.85*vn*dy;
      const speed=Math.hypot(p.vx,p.vy),k=clamp(speed,250,1050)/Math.max(1,speed);
      p.vx*=k;p.vy*=k;
    }
    beep(310+Math.abs(p.vx)*.27,.075,'triangle');
  }
  function step(dt){
    clock+=dt;
    if(wait>0){
      wait-=dt;
      if(wait<=0){reset();$('#sportmsg').textContent=label}return;
    }
    age+=dt;aiThink-=dt;
    const h=down('ArrowRight','KeyD','right')-down('ArrowLeft','KeyA','left');
    const v=down('ArrowDown','KeyS')-down('ArrowUp','KeyW');
    approach(a,aim?aim.x:a.x+h*1000,aim?aim.y:a.y+v*1000,volley?460:1040,dt);
    if(volley){
      if(aiThink<=0){
        aiThink=.13;
        let future=p.x+p.vx*.18;
        if(future>W-r)future=2*(W-r)-future;
        b.target=future>430?future+14+rand(27)-13:670;
        if(p.x>460&&Math.abs(b.x-p.x)<92&&p.y>215&&p.vy>80&&Math.random()<.55)jump(b);
      }
      approach(b,b.target,b.y,312,dt);
      for(const m of [a,b]){
        m.vy+=1600*dt;m.y+=m.vy*dt;
        if(m.y>=floor-R){m.y=floor-R;m.vy=0}
      }
      p.vy+=1130*dt;
    }else{
      const attack=p.x>490&&p.vx>-145;
      const target=attack?p.x+15:800;
      const projected=p.x>400?p.y+p.vy*.09:240+.32*(p.y-240);
      approach(b,target,clamp(projected,65,415),attack?459:385,dt);
      p.vy*=.9992;p.vx*=.9992;
      still=Math.abs(p.vx)<42?still+dt:0;
      if(still>2.4){p.vx=p.x<450?230:-230;p.vy=rand(320)-160;still=0}
    }
    const oldX=p.x;
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    bounce(a);bounce(b);if(wait>0)return;
    if(p.y<r){p.y=r;p.vy=Math.abs(p.vy)*.95}
    if(volley){
      if(p.y>floor-r){goal(p.x<450?1:0);return}
      if(p.x<r||p.x>W-r){p.x=clamp(p.x,r,W-r);p.vx*=-.94}
      const gap=Math.hypot(p.x-450,p.y-262);
      if(gap<r+6&&p.y<=262){
        const nx=(p.x-450)/(gap||1),ny=(p.y-262)/(gap||1),dot=p.vx*nx+p.vy*ny;
        p.x=450+nx*(r+6);p.y=262+ny*(r+6);
        if(dot<0){p.vx-=1.75*dot*nx;p.vy-=1.75*dot*ny}
      }else if(Math.abs(p.x-450)<r+5&&p.y>262){
        const dir=oldX<450?-1:1;p.x=450+dir*(r+5);p.vx=dir*Math.max(100,Math.abs(p.vx)*.8);
      }
    }else{
      if(p.y>H-r){p.y=H-r;p.vy=-Math.abs(p.vy)}
      if(p.x<r||p.x>W-r){
        if(p.y>154&&p.y<326){goal(p.x<450?1:0);return}
        p.x=clamp(p.x,r,W-r);p.vx*=-.96;
      }
    }
    trail.push([p.x,p.y]);if(trail.length>15)trail.shift();
  }
  function circle(x,y,r,fill,stroke,width=3){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  const blue='#236bde',red='#ec483d',ink='#133351';
  function penguin(m,col,d){
    const {x,y}=m;
    ctx.save();ctx.translate(x,y);ctx.scale(d,1);
    ctx.rotate(m.vx*d*.00033);
    for(let i of [-1,1]){
      circle(i*20,31,11,'#ffb833',ink);
      circle(i*37,4+m.vy*.027,11,col,ink);
    }
    circle(0,0,39,col,ink,4);circle(6,6,29,'ivory');circle(22,4,5,ink);circle(23,3,1.6,'white');
    circle(34,15,7,'orange',ink,2);circle(6,12,4,'#ff9b92');
    box(-38,-22,76,9,'white');box(-39,-19,77,4,'#ffc933');
    ctx.restore();
  }
  function beach(){
    const sky=ctx.createLinearGradient(0,0,0,315);
    sky.addColorStop(0,'#43bde5');sky.addColorStop(1,'#ffefb5');box(0,0,W,H,sky);
    circle(708,93,51,'#fff69e');
    for(const x of [90,312,755])for(let i=0;i<5;i++)circle(x+i*22,85+x%73,22+10*Math.sin(i*1.1),'#ffffffcc');
    box(0,307,W,173,'#11aebb');
    for(let i=0;i<20;i++)box((i*109+clock*20)%930-28,311+i*7%42,34,2,'#a6fcf3');
    box(0,360,W,8,'ivory');box(0,368,W,120,'#ffdb8b');box(0,floor,W,6,'white');
    for(let i=0;i<26;i++)box(i*37,375+i*79%65,8,3,'#eab064');
    box(444,262,12,190,ink);box(446,262,5,190,'white');circle(450,262,9,red,ink);
    for(const m of [a,b]){ctx.save();ctx.translate(m.x,446);ctx.scale(1,.15);circle(0,0,48,'#633c2366');ctx.restore()}
    penguin(a,blue,1);penguin(b,red,-1);
  }
  function rink(){
    box(0,0,W,H,'#dff6f5');
    for(let i=0;i<32;i++)box(i*30,0,15,H,'#ffffff33');
    box(448,0,4,H,'#ff827a');circle(450,240,103,'transparent','#ff827a',5);
    circle(450,240,10,red);
    for(const x of [190,710]){
      box(x,0,4,H,'#87c5db');
      for(const y of [97,383]){circle(x,y,55,'transparent','#87c5db');circle(x,y,6,'#87c5db')}
    }
    for(const [m,col,x] of [[a,blue,0],[b,red,W]]){
      circle(x,240,142,col+'19',col,5);box(x?x-14:0,140,14,200,col);
      circle(m.x,m.y+6,R,ink);circle(m.x,m.y,R,col,ink,4);
      circle(m.x,m.y,29,'transparent','white',3);
      circle(m.x,m.y,18,ink);circle(m.x,m.y-5,17,col,'#ffffff66',3);
    }
  }
  function paint(){
    if(volley)beach();else rink();
    trail.forEach(([x,y],i)=>circle(x,y,r*(.38+.04*i),'#ffffff88'));
    circle(p.x,p.y+4,r,ink);circle(p.x,p.y,r,volley?'#ffe044':'#253c54',ink);
    if(volley){
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(clock*4);box(-3,-17,6,34,'white');box(-17,-3,34,6,'white');ctx.restore();
    }else circle(p.x,p.y,9,'#ebfcff');
    if(!live){box(0,0,W,H,'#0d213a25')}
  }
  function frame(t){
    acc+=live&&!dialog.open?Math.min(.05,(t-previous)/1000):0;previous=t;
    while(acc>=1/120&&live){step(1/120);acc-=1/120}
    paint();raf=requestAnimationFrame(frame);
  }
  function start(){
    render(`<div class="scoreboard"><b>あなた</b><strong id="points">0 : 0</strong><b>ソラ</b></div>
      <div class="arena"><canvas id="sport" width="900" height="480" aria-label="${label}"></canvas>${mainBtn('start','試合開始')}</div>
      <div class="sportsline"><span id="sportmsg">${label}</span><button class="btn" id="pause" hidden data-act="pause">一時停止</button></div>
      ${volley?ops(btn('left','◀ 左'),btn('right','右 ▶'),mainBtn('jump','ジャンプ')):''}
      <p>${volley?'左右キーで移動、スペースでジャンプ。画面のボタンでも操作できます。':'左の青いマレットをドラッグ、マウス、または矢印キーで動かします。'}　5点先取</p>`);
    const startBtn=$('[data-act="start"]');startBtn.id='start';
    canvas=$('#sport');ctx=canvas.getContext('2d');reset();
    canvas.onpointerdown=canvas.onpointermove=pointer;
    canvas.onpointercancel=()=>{aim=null};

    for(const el of document.querySelectorAll('.actions button')){
      el.onpointerdown=e=>{
        if(!live)return;
        e.preventDefault();el.setPointerCapture(e.pointerId);aim=null;
        if(el.dataset.act==='jump')jump(a);else held.add(el.dataset.act);
      };
      el.onlostpointercapture=()=>held.delete(el.dataset.act);
    }
    addEventListener('keydown',key);addEventListener('keyup',key);addEventListener('blur',pause);
    document.addEventListener('visibilitychange',hide);frame(performance.now());
  }
  return {start,act(s){
    if(s==='start'){begin();canvas.tabIndex=-1;canvas.focus()}
    if(s==='pause')pause();
    if(live&&s==='jump')jump(a);
  },destroy(){
    cancelAnimationFrame(raf);removeEventListener('keydown',key);removeEventListener('keyup',key);
    document.removeEventListener('visibilitychange',hide);removeEventListener('blur',pause);
  },rules:volley?'<p>左の青いペンギンを操作し、相手コートに落とすと1点。自分側で4回触れると相手の得点です。壁と天井は跳ね返ります。</p><p>左右キーか画面下のボタンで移動。スペース、↑、ジャンプボタンで跳びます。ボールを右肩近くで受けると前に飛びます。マウスでも移動でき、コート上部を押すとジャンプします。</p><p>5点先取。Pで一時停止・再開。</p>':'<p>あなたは左の青。右端の赤いゴールを狙ってパックを弾きます。先に5点取ると勝ちです。</p><p>左半分でドラッグ、マウス移動、または矢印キー。打つ速度と当たる角度でパックの方向が変わります。Pで一時停止・再開。</p>'};
}
games.hockey=()=>sports(false);
games.volley=()=>sports(true);
