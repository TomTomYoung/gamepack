"use strict";
const groups=['すべて','トランプ','スポーツ','花札・卓上','豆腐','お気に入り'];
const catalog=[
  ['freecell','フリーセル',1,'4つの空き枠で道を作る','#28b497'],
  ['hockey','エアホッケー',2,'パックを弾いて5点先取','#56c8ed'],
  ['sumo','豆腐相撲',4,'土俵に残るのはどっち？','#81c2b6'],
  ['daifugo','大富豪',1,'革命・8切り・地方ルール','#a286e3'],
  ['sevens','七並べ',1,'7からつなげる4人戦','#fa6948'],
  ['reversi','リバーシ',3,'石を挟んで盤を染める','#55c59b'],
  ['yacht','YACHT',3,'5個のサイコロで役作り','#ff7d84'],
  ['blackjack','ブラックジャック',1,'ヒットかスタンドで21へ','#198770'],
  ['spider','スパイダー',1,'KからAをつないで8組','#8671cd'],
  ['volley','バレーボール',2,'ペンギンの浜辺対決','#ffb955'],
  ['koi','こいこい',3,'花札で三局勝負','#f9b438'],
  ['bowling','豆腐ボウリング',4,'弾む一投でストライク','#ffb84a'],
  ['hearts','ハーツ',1,'ハートと♠Qを避ける4人戦','#ff8679'],
  ['hasami','はさみ将棋',3,'縦横に挟んで5枚先取','#ed8c54'],
  ['memory','神経衰弱',1,'覚えてそろえる10組','#a996f0'],
  ['nabe','ぷるぷる豆腐なべ',4,'具材を落として連鎖を狙う','#53b5d4'],
  ['klondike','クロンダイク',1,'山札をめくるソリティア','#eba547'],
  ['bridge','セブンブリッジ',1,'組と付け札で上がりを狙う','#49c4a5'],
  ['gomoku','五目並べ',3,'縦・横・斜めに5つつなぐ','#e7a451'],
  ['pro-wrestling','豆腐プロレス',4,'リングの上で技を決める','#f85e56'],
  ['oldmaid','ばばぬき',1,'ジジ抜き・Q抜きにも対応','#73b5ed'],
  ['shogi','豆腐将棋',4,'具材で指す将棋と大局将棋','#72bab2'],
  ['pageone','ページワン',1,'あと1枚で忘れずに宣言','#ef7589'],
  ['chinchiro','豆腐チンチロリン',4,'丼の中でサイコロ勝負','#7696ed'],
  ['lab','豆腐の物理実験室',4,'切ってつまんで素材を比較','#f6a395'],
  ['bowling-3d','豆腐ボウリング 3D',4,'ゆで卵を転がして、豆腐を崩そう','#ffbc4a'],
  ['sugoroku','すごろく',3,'宝島で一番乗りを目指せ','#50ccdb'],
  ['life','人生すごろく',3,'仕事や暮らしを選んで街を巡る','#ffa878']
].map(([id,title,cat,desc,color],i)=>({id,title,cat,desc,color,no:String(i+1).padStart(2,'0'),src:cat===4?id:null}));
let favorites=new Set(read('favorites',[])),filter=0,menuY=0;
const covers=new Map();
function tiles(){
  const list=catalog.filter(x=>filter===0||filter===x.cat||filter===5&&favorites.has(x.id));
  $('#count').textContent=list.length+' 本';
  $('#grid').innerHTML=list.map(x=>{
    if(!covers.has(x.id))covers.set(x.id,cover(x));
    return `<article>
      <a class="tile" href="#${x.id}"><div class="art">${covers.get(x.id)}<span class="no">${x.no}</span></div>
      <div class="caption"><h2>${x.title}</h2><p>${x.desc}</p>${icon('arrow')}</div></a>
      <button class="fav" data-fav="${x.id}" aria-pressed="${favorites.has(x.id)}" aria-label="${x.title}のお気に入り">${icon('heart')}</button>
    </article>`;
  }).join('')||`<div class="emptyFav">${icon('heart')}<p>ゲームのハートを押すと、ここに並びます。</p><button class="btn" data-filter="0">すべてのゲームへ</button></div>`;
  document.querySelectorAll('nav button').forEach(b=>b.ariaPressed=String(+b.dataset.filter===filter));
}
function home(){
  // Face settings can change while the menu is closed.
  for(const item of catalog)if(item.cat===1)covers.delete(item.id);
  const recent=catalog.find(x=>x.id===read('last',''));
  app.innerHTML=`<header class="mast"><div class="wrap">
  <h1><img src="icon.svg" alt="">GAME<span>PACK</span></h1>
  ${recent?`<a class="recent" href="#${recent.id}"><small>前回遊んだゲーム</small><b>${recent.title}</b>${icon('arrow')}</a>`:'<span class="strap">ゲームパック</span>'}
  </div></header><main class="wrap library">
  <div class="heading"><h2>ゲームを選ぶ</h2><b id="count"></b></div>
  <nav aria-label="ジャンル">${groups.map((g,i)=>`<button data-filter="${i}">${!i?icon('grid'):i===5?icon('heart'):''}${g}</button>`).join('')}</nav>
  <div id="grid"></div></main><footer class="wrap">GAMEPACK <a href="https://github.com/TomTomYoung/gamepack">GitHub ↗</a></footer>`;
  tiles();scrollTo(0,menuY);
}
app.addEventListener('click',e=>{
  const fav=e.target.closest('[data-fav]'),tab=e.target.closest('[data-filter]');
  if(fav){
    const id=fav.dataset.fav;
    if(favorites.has(id))favorites.delete(id);else favorites.add(id);
    save('favorites',[...favorites]);fav.ariaPressed=String(favorites.has(id));
    if(filter===5)tiles();return;
  }
  if(tab){filter=+tab.dataset.filter;tiles()}
});
function route(){
  clearTimeout(timer);game?.destroy?.();dialog.close();game=null;
  if(!current)menuY=scrollY;
  current=catalog.find(c=>c.id===location.hash.slice(1));
  document.title=current?current.title+'｜GAMEPACK':'GAMEPACK｜ゲームパック';
  document.body.className=current?current.src?'embedded':'play':'home';
  if(current){save('last',current.id);openGame()}else {window.gpMusic?.select('');home()}
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
addEventListener('hashchange',route);route();
