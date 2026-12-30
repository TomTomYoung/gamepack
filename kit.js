"use strict";
const games = {}, $ = q=>document.querySelector(q), app=$('#app'), dialog=$('#dialog');
const range = n=>Array.from({length:n},(_,i)=>i);
const rand = n=>Math.floor(Math.random()*n);
const pick = a=>a[rand(a.length)];
const clamp = (n,a,b)=>Math.max(a,Math.min(n,b));
function shuffle(list){
  for(let i=list.length-1;i>0;--i){
    const j=rand(i+1);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
const take = (a,v)=>{const i=a.indexOf(v);if(i>=0)return a.splice(i,1)[0]};
const sum = a=>a.reduce((x,y)=>x+y,0);
function read(key,def){
  try{return JSON.parse(localStorage.getItem('gp1.'+key))??def}catch{return def}
}
function save(key,x){try{localStorage.setItem('gp1.'+key,JSON.stringify(x))}catch{}}
let sound=read('sound',true), context;
function beep(freq=490,length=.065,type='sine'){
  if(!sound||!window.AudioContext)return;
  try {
    context??=new AudioContext();
    if(context.state==='suspended')context.resume();
    const t=context.currentTime, osc=context.createOscillator(), g=context.createGain();
    osc.type=type;osc.frequency.value=freq;
    osc.frequency.exponentialRampToValueAtTime(freq*.68,t+length);
    g.gain.setValueAtTime(.075,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(g).connect(context.destination);osc.start();osc.stop(t+length);
  }catch{}
}
const svg=(content,v='0 0 24 24',cls='')=>`<svg class="${cls}" viewBox="${v}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
function icon(key){
  const p={
    back:'M20 12H4m7-7-7 7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',
    reset:'M4 5v6h6M4 11a8 8 0 1 1 2 7',help:'M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    heart:'M12 21 3.8 13C-2 6 6.6 0 12 6.8 17.4 0 26 6 20.2 13Z',
    music:'M9 18V5l11-2v13M9 9l11-2M9 18a3 2.5 0 1 0-6 0 3 2.5 0 1 0 6 0m11-2a3 2.5 0 1 0-6 0 3 2.5 0 1 0 6 0',
    musicOff:'M3 3l18 18M9 18V9m1-4 10-2v12M9 18a3 2.5 0 1 0-6 0 3 2.5 0 1 0 6 0M16 14a3 2.5 0 1 0 4 3',
    mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m-6 0 6-6',
    sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
    close:'M5 5l14 14M5 19 19 5',expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
    grid:'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z'
  };
  return svg(`<path d="${p[key]}" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,undefined,'icon');
}
const btn=(act,label,on=true,cls='')=>`<button type="button" class="btn ${cls}" data-act="${act}" ${on?'':'disabled'}>${label}</button>`;
const mainBtn=(act,label,on=true)=>btn(act,label,on,'primary');
const ops=(...xs)=>`<div class="actions">${xs.join('')}</div>`;
const line=(msg)=>`<div class="message" role="status">${msg}</div>`;
const players=['あなた','ソラ','レン','ハナ'];
function badge(i){
  const fill=['#3bb8ea','#ff8066','#4bcbac','#c89cff'][i];
  const face=i===2?'<path fill="currentColor" d="M4 10h16l-2 5h-4l-2-3-2 3H6Z"/>':'<circle cx="8" cy="12" r="1.4"/><circle cx="16" cy="12" r="1.4"/>';
  return svg(`<circle cx="12" cy="12" r="11" fill="${fill}" stroke="currentColor" stroke-width="1.5"/>${face}<path d="M9 16q3 3 6 0" stroke="currentColor" stroke-width="1.5" fill="none"/>`,undefined,'avatar');
}
function seats(values,turn,names=players){
  return `<div class="seats">${values.map((v,i)=>`<div class="seat ${i===turn?'current':''}"><span>${names===players?badge(i):''}${names[i]}</span><b>${v}</b></div>`).join('')}</div>`;
}
let game, current, timer;
function later(fn,ms=540){
  clearTimeout(timer);
  const run=()=>{if(dialog.open||document.hidden){timer=setTimeout(run,120);return}fn()};
  timer=setTimeout(run,ms);
}
function show(title,body,footer=mainBtn('close','閉じる')){
  dialog.innerHTML=`<h2 id="heading">${title}</h2><div class="copy">${body}</div>${ops(footer)}`;
  if(!dialog.open)dialog.showModal();
}
function finish(title,detail,win,score){
  if(game.ended)return;
  game.ended=true;
  const key=game.settings?cardSettings.recordKey(current.id,game.settings):'record.'+current.id, rec=read(key,{plays:0,wins:0,best:null});
  rec.plays++;if(win===true)rec.wins++;
  if(Number.isFinite(score))rec.best=Math.max(rec.best??-Infinity,score);
  save(key,rec);
  const record=rec.best!==null?`自己ベスト　${rec.best}点`:`通算 ${rec.plays} 戦　${rec.wins} 勝`;
  game.result={title,detail,record};beep(win?980:245,.34);showEnd();
}
function showEnd(){
  const {title,detail,record}=game.result;
  show(title,`<p>${detail}</p><p class="record">${record}</p>`,btn('close','盤面を見る')+mainBtn('again','もう一度'));
}
function render(html){
  const target=$('#field');if(!target)return;
  target.innerHTML=html;
}
function openGame(){
  clearTimeout(timer);game?.destroy?.();dialog.close();game=null;
  app.innerHTML=`<header class="bar"><a class="back" href="#menu">${icon('back')}一覧</a><h1>${current.title}</h1><div class="controls">${current.src?
    btn('wide',icon('expand')+'<span>全画面</span>'):
    btn('music',icon('music'))+btn('sound',icon(sound?'sound':'mute'))+btn('reset',icon("reset")+'<span>最初から</span>')+btn('help',icon('help')+'<span>遊び方</span>')}</div></header>${current.src?
    `<iframe title="${current.title}" allow="fullscreen" src="tofu/${current.src}/index.html"></iframe>`:
    `<main id="field" class="${current.id}"></main>`}`;
  for(const [act,label] of Object.entries({help:'遊び方',sound:sound?'音を消す':'音を出す',reset:'最初から',wide:'全画面'})){
    const el=$('[data-act="'+act+'"]');if(el)el.ariaLabel=label;
  }
  window.gpMusic?.select(current.id);
  if(!current.src){
    game=games[current.id]();
    if(game.settings){
      $('#field').insertAdjacentHTML('beforebegin','<div class="cr-bar">'+btn('viewRules','ルール設定')+'<span>'+cardSettings.summary(current.id,game.settings)+'</span></div>');
    }
    game.start();
  }else setTimeout(()=>$('iframe')?.focus(),60);
  scrollTo(0,0);
}
document.addEventListener('click',e=>{
  const node=e.target.closest('[data-act]');
  if(!node||node.disabled||!current)return;
  const cmd=node.dataset.act;
  if(cmd==='wide'){
    const frame=$('iframe');
    if(frame?.requestFullscreen&&document.fullscreenEnabled)frame.requestFullscreen().catch(()=>window.location.assign(frame.src));
    else if(frame)location.assign(frame.src);
    return;
  }
  if(cmd==='viewRules'&&game?.settings){cardSettings.open();return}
  if(cmd==='music'){window.gpMusic?.toggle();return}
  if(cmd==='sound'){
    sound=!sound;save('sound',sound);window.gpMusic?.update();node.innerHTML=icon(sound?'sound':'mute');node.ariaLabel=sound?'音を消す':'音を出す';beep();return;
  }
  if(cmd==='close'){dialog.close();return}
  if(cmd==='again'||(game?.ended&&cmd==='reset')){game?.newDeal?.();openGame();return}
  if(cmd==='reset'&&game?.resetDialog){game.resetDialog();return}
  if(cmd==='reset'){show('最初から遊びますか？','今の対局や得点はリセットされます。',btn('close','戻る')+mainBtn('again','最初から'));return}
  if(cmd==='help'){show(current.title,game.rules);return}
  if(game?.ended){
    if(cmd.startsWith('view'))game.act(cmd);else showEnd();
    return;
  }
  beep();game?.act?.(cmd);
});
dialog.addEventListener('close',()=>{
  if(!dialog.open&&game?.ended&&!$('#result')&&$('#field')){
    const el=document.createElement('div');el.id='result';
    el.innerHTML=ops(btn('end','結果を見る'),mainBtn('again','もう一度'));
    $('#field').prepend(el);
  }
});
