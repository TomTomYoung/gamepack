"use strict";
// Shared menu, validation and per-game storage. The first preset is the original GAMEPACK table.
const cardSettings=(()=>{
  const schemas={},cache={},defaults={};
  function register(id,sections,presets){
    const fields=sections.flatMap(section=>section.slice(1));
    const values=Object.fromEntries(fields.map(([key,label,help,value])=>[key,value]));
    defaults[id]=values;
    schemas[id]={sections,fields,presets:presets.map(([name,changes])=>[name,{...values,...changes}])};
  }
  const rounds={1:'1局',3:'3局',5:'5局',7:'7局',10:'10局'};
  const scope={0:'なし',1:'1枚まで',2:'枚数まで任意',3:'枚数分必須'};
  const city={jokers:2,lock:1,fall:true,cut:1,runRev:0,banHigh:true,banCut:true,banJoker:true,banSpade:true,runJoker:true,big:true,blind:true};
  const town={four:true,lock:1,fall:true,skip:2,give:2,drop:2,back:true,nine:true,bomb:1,banHigh:true,banJoker:true,banCut:true};
  register('daifugo',[
    ['基本',
      ['rounds','対戦の長さ','合計点が並べば最終局の上位が優勝。',3,rounds],
      ['jokers','ジョーカー','単独なら最強。2枚一緒に出すと場が流れます。',1,{0:'なし',1:'1枚',2:'2枚'}],
      ['opening','第1局の開始','♦3の持ち主に、♦3を出す義務を付けられます。',0,{0:'♦3を出す',1:'♦3の人から',2:'あなたから',3:'ランダム'}],
      ['leader','次局の親','交換後に先手を決めます。',0,{0:'大貧民',1:'大富豪',2:'♦3の人',3:'ランダム'}],
      ['trade','順位による交換','大富豪と大貧民、富豪と貧民の順。下位は強い札から渡します。',2,{0:'なし',1:'各1枚',2:'2枚・1枚',3:'3枚・2枚'}],
      ['blind','同時交換','相手が渡す札は、自分が選び終わるまで伏せます。',false,null,r=>r.trade>0],
      ['fall','都落ち','前の大富豪より先に他の人が正しく上がると、前の大富豪は退場。反則者よりは上位です。',false]],
    ['出し方',
      ['runs','階段','同じマークの連番。K・A・2は可、A・2・3は不可。',3,{0:'なし',3:'3枚以上',4:'4枚以上'}],
      ['runJoker','階段にジョーカー','欠けた数字に使えます。複数の並びが可能なら最も強い並びを採用。',false,null,r=>r.runs&&r.jokers],
      ['big','5枚・6枚組','同じ数字の組にジョーカーを足して4枚を超えても出せます。',false,null,r=>r.jokers],
      ['lock','マーク縛り','同じマークが続くと固定。部分縛りでは共通分だけ固定します。',0,{0:'なし',1:'完全一致',2:'部分縛り'}],
      ['step','数字縛り','強さが1段ずつ続くと、以降も1段上に限定。単独ジョーカーは例外です。',false],
      ['rejoin','パス後の復帰','オンなら誰かが場の札を更新すると再び参加できます。',false],
      ['counter','スペ3返し','ジョーカー単独に♠3を返すと、縛りを無視して場が流れます。',true,null,r=>r.jokers]],
    ['革命・流し',
      ['rev','革命・革命返し','同じ数字の4枚以上で局中の強さが逆転。再発で戻ります。',true],
      ['runRev','階段革命','指定枚数以上の階段で革命。',5,{0:'なし',4:'4枚以上',5:'5枚以上'},r=>r.runs],
      ['back','11バック','Jを出すたび場が流れるまで強さが反転。革命中なら一時的に通常順。',false],
      ['cut','8切り','8を出すと場が流れ、出した人から再開。',2,{0:'なし',1:'単独・組のみ',2:'階段も含む'}],
      ['four','4止め','単独の8切りに対し、手番順に実物の4を2枚出せます。出した人が場を流し、次の親になります。',false,null,r=>r.cut],
      ['sand','砂嵐','実物の3を3枚なら枚数や縛りを無視して出せ、場が流れます。',false],
      ['six','ろくろ首','実物の6を2枚で場を流します。',false],
      ['ambulance','救急車','実物の9を2枚で場を流します。',false],
      ['coup','クーデター','実物の9を3枚で革命を起こします。',false]],
    ['特殊札',
      ['skip','5飛び','次に出せる人を飛ばします。出した人の番まで戻ると場が流れます。',0,{0:'なし',1:'常に1人',2:'5の枚数分'}],
      ['give','7渡し','7の枚数が上限。パスした相手にも渡せます。必須のときは残りの手札が上限です。',0,scope],
      ['sendTo','7渡しの相手','指定する場合も上がった人と退場した人は除きます。',0,{0:'次の人',1:'相手を選ぶ'},r=>r.give],
      ['nine','9リバース','9を出した手ごとに、局の進行方向が反転します。',false],
      ['drop','10捨て','10の枚数まで手札を捨てます。追加で捨てた札の効果は発生しません。',0,scope],
      ['bomb','Qの効果','ボンバーは数字を1つ指定して全員が該当札を捨てます。リバースは進行方向を反転。',0,{0:'なし',1:'Qボンバー',2:'Qリバース'}],
      ['runFX','階段でも発動','5・7・9・10・J・Qの実物が対象。8切りは別に設定します。',false,null,r=>r.runs]],
    ['反則',
      ['banHigh','最強の数字で上がる','通常の2、逆転時の3を含む最終手を反則にします。',false],
      ['banJoker','ジョーカー上がり','組・階段に含めた場合も反則にします。',false,null,r=>r.jokers],
      ['banCut','8切り上がり','実際に8切りが発動する最終手を反則にします。',false,null,r=>r.cut],
      ['banSpade','♠3上がり','♠3単独の最終手を反則にします。スペ3返しも対象です。',false],
      ['banEffect','渡し・捨て上がり','7渡し・10捨ての追加操作で手札を空にすると反則です。',false,null,r=>r.give||r.drop]]
  ],[['標準',{}],['シンプル',{runs:0,runRev:0,rev:false,cut:0,counter:false}],['縛り・都落ち',city],['地方ルール',town]]);
  register('oldmaid',[
    ['基本',
      ['mode','遊び方','ジジ抜きは伏せた1枚を最後に公開。Q抜きではQを1枚抜きます。',0,{0:'ババ抜き',1:'ジジ抜き',2:'Q抜き'}],
      ['count','参加人数','あなた以外はCPUです。',4,{2:'2人',3:'3人',4:'4人'}],
      ['color','色合わせ','数字と色が両方一致するペアだけを捨てます。',false],
      ['first','最初の手番','手札がなくなった人は飛ばします。',0,{0:'あなた',1:'ランダム'}],
      ['reverse','逆回り','右隣から引き、右隣に手番を渡します。',false],
      ['bonus','ペアで続投','ペアができたらもう1枚引きます。',false],
      ['mix','引く前に混ぜる','引かれる人の手札を手番ごとに並べ直します。',false],
      ['secret','ペアを伏せる','他人同士でできたペアの数字を隠します。',false]]
  ],[['標準',{}],['ジジ抜き',{mode:1}],['Q抜き',{mode:2,color:true}],['色合わせ',{color:true,bonus:true}]]);
  register('blackjack',[
    ['基本',
      ['rounds','対戦の長さ','手持ちが10枚未満になったときも終了します。',10,{...rounds,20:'20局',30:'30局'}],
      ['chips','初期チップ','ゲーム専用です。最後に初期枚数を超えれば勝ち。',100,{50:'50枚',100:'100枚',200:'200枚',500:'500枚'}],
      ['decks','デッキ数','毎局、指定した組数の札を混ぜ直します。',1,{1:'1組',2:'2組',4:'4組',6:'6組',8:'8組'}],
      ['soft','ソフト17で引く','ディーラーがAを11と数えて17になったとき、さらに1枚引きます。',false],
      ['payout','ブラックジャックの利益','最初の2枚で21のときの利益。分割した手は対象外です。',15,{15:'1.5倍',12:'1.2倍',10:'等倍',20:'2倍'}],
      ['charlie','ファイブカード','5枚で21以下なら勝ち。ディーラーの初手21が優先。',false]],
    ['追加の操作',
      ['double','ダブル','最初の2枚で同額を追加し、1枚だけ引きます。',1,{0:'なし',1:'制限なし',2:'9〜11のみ',3:'10・11のみ'}],
      ['split','スプリット','同じ点数なら10と絵札も分割可。同じランクなら同じ数字か同じ絵札に限定。',1,{0:'なし',1:'同じ点数',2:'同じランク'}],
      ['max','分割後の手数','上限まで同じ条件で再分割できます。',2,{2:'2手まで',3:'3手まで',4:'4手まで'},r=>r.split],
      ['das','分割後のダブル','分割した2枚にもダブルの条件を適用します。',true,null,r=>r.split&&r.double],
      ['aces','Aの分割後は1枚だけ','オンなら追加の1枚で終了。再分割もできません。',true,null,r=>r.split],
      ['surrender','サレンダー','相手の初手21を確認後、分割前の2枚なら半分を返して降りられます。',false],
      ['insurance','インシュランス','相手の表がAなら賭けた枚数の半分で保険。相手が初手21なら保険分の3倍が戻ります。',false]]
  ],[['標準',{}],['シンプル',{split:0,double:0}],['追加操作あり',{surrender:true,insurance:true,max:4,decks:6}],['5枚勝ち',{charlie:true}]]);
  function normalize(id,source){
    const data={};
    for(const [k,,,v,choices] of schemas[id].fields){
      const raw=source?.[k];
      data[k]=(choices?Number.isInteger(raw)&&Object.hasOwn(choices,raw):typeof raw==='boolean')?raw:v;
    }
    return data;
  }
  function get(id){
    return normalize(id,cache[id]??read('rules.'+id,{}));
  }
  function profile(id,data){
    return schemas[id].presets.find(([,p])=>Object.keys(p).every(k=>p[k]===data[k]))?.[0]??'カスタム';
  }
  function summary(id,r){
    if(id==='oldmaid')return ['ババ抜き','ジジ抜き','Q抜き'][r.mode]+'・'+r.count+'人'+(r.color?'・色合わせ':'');
    if(id==='blackjack')return r.rounds+'局・'+r.decks+'組・'+(r.soft?'ソフト17で引く':'17で止まる');
    return r.rounds+'局・ジョーカー'+r.jokers+'枚・'+profile(id,r);
  }
  function open(){
    const id=current.id,{sections,presets,fields}=schemas[id];
    let draft=get(id),tab=0;
    const old={...draft};
    show(current.title+'のルール設定','<div id="cr-editor"></div>',btn('close','戻る')+'<button class="btn primary" id="cr-apply">保存して新しく開始</button>');
    const editor=$('#cr-editor'),apply=$('#cr-apply');
    editor.innerHTML='<div class="cr-presets"></div><div class="cr-save"><div class="cr-tip" role="status"></div></div><div class="cr-tabs"></div><div class="cr-list"></div>';
    $('.cr-save').append(apply.closest('.actions'));
    const list=$('.cr-list');
    function refresh(){
      const name=profile(id,draft);
      for(const b of editor.querySelectorAll('[data-preset]'))b.setAttribute('aria-pressed',String(b.textContent===name));
      for(const [key,,,,,when] of fields){
        const input=$('#cr-'+key);
        if(input&&when){
          input.disabled=!when(draft);
          input.closest('label').querySelector('.cr-why').textContent=input.disabled?({
            blind:'交換を有効にしてください',runJoker:'階段とジョーカーが必要です',big:'ジョーカーが必要です',
            counter:'ジョーカーが必要です',runRev:'階段が必要です',runFX:'階段が必要です',banJoker:'ジョーカーが必要です',
            four:'8切りが必要です',sendTo:'7渡しが必要です',banCut:'8切りが必要です',banEffect:'7渡しか10捨てが必要です',
            max:'スプリットが必要です',das:'ダブルとスプリットが必要です',aces:'スプリットが必要です'
          })[key]:'';
        }
      }
      apply.disabled=fields.every(([k])=>draft[k]===old[k]);
      $('.cr-tip').innerHTML='<b>'+summary(id,draft)+'</b><span>'+(apply.disabled?'現在の設定':'保存すると今の対戦は終了します')+'</span>';
    }
    function display(){
      $('.cr-presets').innerHTML=presets.map(([name],i)=>'<button data-preset="'+i+'">'+name+'</button>').join('');
      $('.cr-tabs').innerHTML=sections.length===1?'':sections.map(([name],i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+name+'</button>').join('');
      list.innerHTML=sections[tab].slice(1).map(([k,label,help,v,choices])=>{
        const input=choices?'<select id="cr-'+k+'">'+Object.entries(choices).map(([a,b])=>'<option value="'+a+'" '+(+a===draft[k]?'selected':'')+'>'+b+'</option>').join('')+'</select>':
          '<input type="checkbox" role="switch" id="cr-'+k+'" '+(draft[k]?'checked':'')+'>';
        return '<label class="cr-row"><span><b>'+label+'</b><small>'+help+'</small><small class="cr-why"></small></span>'+input+'</label>';
      }).join('');
      list.scrollTop=0;refresh();
    }
    editor.onclick=e=>{
      const {preset,tab:t}=e.target.dataset;
      if(preset!==undefined){draft={...presets[+preset][1]};tab=0;display()}
      if(t!==undefined){tab=+t;display()}
    };
    editor.onchange=e=>{
      const input=e.target;
      draft[input.id.slice(3)]=input.type==='checkbox'?input.checked:+input.value;refresh();
    };
    apply.onclick=()=>{
      if(apply.disabled)return;
      cache[id]=normalize(id,draft);save('rules.'+id,cache[id]);openGame();
    };
    display();dialog.scrollTop=0;editor.querySelector('button[aria-pressed=true]')?.focus({preventScroll:true});
  }
  function details(id,r){
    return '<p><b>今回の設定　'+profile(id,r)+'</b></p>'+schemas[id].sections.map(([title,...entries])=>{
      const list=entries.filter(([k,,,,,when])=>!when||when(r)).map(([key,label,help,v,choices])=>
        '<div class="cr-rule"><strong>'+label+'　'+(choices?choices[r[key]]:r[key]?'あり':'なし')+'</strong><small>'+help+'</small></div>');
      return '<details><summary>'+title+'の設定</summary>'+list.join('')+'</details>';
    }).join('');
  }
  function recordKey(id,r){
    if(!r||profile(id,r)==='標準')return 'record.'+id;
    const values=schemas[id].fields.map(([k,,,,,when])=>when&&!when(r)?'-':Number(r[k]));
    return 'record.'+id+'.'+values.join('.');
  }
  return {recordKey,get,open,profile,details,summary,defaults,schemas,normalize};
})();
