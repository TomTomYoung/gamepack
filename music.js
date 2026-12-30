"use strict";

// One reusable media element per document. A file URL works in the downloaded
// game as well as on a web server, without fetching the other six scores.
function createLoopPlayer(urlFor,volume){
  const audio=new Audio();
  audio.loop=true;
  audio.volume=volume;
  audio.preload='none';
  let track='',enabled=false,paused=false,away=false;
  function sync(){
    if(!track||!enabled||paused||away||document.hidden){
      audio.pause();
      return;
    }
    if(!audio.hasAttribute('src'))audio.src=urlFor(track);
    // When a direct link opens before a gesture, retry on the next input.
    if(audio.paused&&!audio.error)audio.play()?.catch(()=>{});
  }
  function release(){
    audio.pause();
    if(audio.hasAttribute('src')){
      audio.removeAttribute('src');
      audio.load();
    }
  }
  for(const event of ['pointerdown','keydown','click']){
    document.addEventListener(event,()=>{
      if(track&&audio.paused)sync();
    },{capture:true,passive:true});
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{away=true;audio.pause()});
  window.addEventListener('pageshow',()=>{away=false;sync()});
  return {
    select(key,on){
      if(track!==key){release();track=key}
      paused=false;
      enabled=on;
      sync();
    },
    enable(on){enabled=on;sync()},
    pause(on){paused=on;sync()}
  };
}

window.gpMusic=(()=>{
  const tracks={
    freecell:'terrace',klondike:'terrace',spider:'slate',
    daifugo:'trick',blackjack:'trick',bridge:'trick',hearts:'trick',
    sevens:'confetti',memory:'confetti',oldmaid:'confetti',pageone:'confetti',
    hockey:'current',volley:'lagoon',koi:'ink',hasami:'ink',
    gomoku:'slate',reversi:'slate',yacht:'trick',
    sugoroku:'confetti',life:'terrace'
  };
  const player=createLoopPlayer(key=>'assets/music/'+key+'.mp3',.32);
  let musicOn=read('music',true);
  function paint(){
    const b=$('[data-act="music"]');
    if(!b)return;
    const on=sound&&musicOn;
    b.setAttribute('aria-pressed',String(on));
    b.setAttribute('aria-label','BGM');
    b.disabled=!sound;
    b.title=!sound?'音を出すとBGMを切り替えられます':on?'BGMを止める':'BGMを流す';
    b.innerHTML=icon(on?'music':'musicOff')+'<span>BGM</span>';
  }
  function update(){player.enable(sound&&musicOn);paint()}
  return {
    select(id){player.select(tracks[id]||'',sound&&musicOn);paint()},
    update,
    toggle(){musicOn=!musicOn;save('music',musicOn);update()},
    pause:player.pause
  };
})();
