// ローグライトの流れ：タイトル、デッキ編成、戦いの開始、報酬、お守り、結果画面（マップは map.js）
'use strict';

const scr=$('#scr');
// bg＝背景の絵のクラス。'win'＝戦いに勝ったあと（報酬・呪文・お守り）のしめ縄の絵、'evbg ev-◯'＝「？」マスのできごとの絵
function showScreen(html,bg=''){
 UI.mode='none'; UI.sel=null; UI.info=null; UI.menu=null; UI.confirm=null; UI.peek=false; UI.look=null; UI.zoom=null; UI.learn=null;
 $('#sheet').classList.remove('on');
 $('#fxl').innerHTML=''; $('#fxl').dataset.t='';
 scr.innerHTML=html; scr.className='on '+bg; scr.scrollTop=0;
 renderModal();
}
function hideScreen(){ scr.classList.remove('on'); scr.innerHTML=''; }
const def=id=>({u:0,id,ex:false,t:0});

function showTitle(){
 G=null; RUN=null;
 const s=loadRun();
 // セーブがあれば「つづきから」を出す。「はじめから」は続きのデータを消すので、確認してから
 const btns=s?`<button class="btn" data-go="cont">つづきから</button><button class="btn ghost" data-go="restart">はじめから</button>`:`<button class="btn" data-go="new">はじめる</button>`;
 const info=s?`<p class="sv">前回の続き：${saveLabel(s)}</p>`:'';
 showScreen(`<div class="ttl"><h1>あやかし札</h1><p class="sub">憑依カードバトル　デモ版</p><div class="fan"><div class="moon"></div>${cardHTML(def('amaterasu'),'big',true)}${cardHTML(def('orochi'),'big',true)}${cardHTML(def('kappa'),'big',true)}</div>${info}<div class="btns">${btns}<button class="btn ghost" data-a="menu" data-t="rules">あそびかた</button></div><p class="note">デモ版：カードの数値はすべて仮のものです<br>進み具合は、このブラウザに自動でセーブされます</p></div>`);
}
// はじめる → まずデッキを3つから選ぶ（選ぶまではセーブしない）
function newRun(){ G=null; RUN=null; starterSel=null; drawStarter(); }
function drawStarter(){
 showScreen(`<div class="wrap"><h2>デッキを選ぶ</h2><p class="lead">最初の10枚を選ぼう。戦い方がそれぞれ違います。勝つたびに札が増えていきます。</p>${STARTERS.map(s=>{const on=starterSel===s.id,ids=s.deck.slice().sort((a,b)=>C[a].p-C[b].p);return `<div class="sdk${on?' on':''}" data-starter="${s.id}" role="button" tabindex="0" aria-pressed="${on}"><div class="sdh"><span class="seal">${s.g}</span><div><b>${s.n}</b><p>${s.d}</p></div></div>${on?`<p class="tip">${s.tip}</p>`:''}<div class="strip">${ids.map(id=>`<button class="mc" data-look="${id}" aria-label="${C[id].n}のくわしい説明">${cardHTML(def(id),'',true)}</button>`).join('')}</div></div>`;}).join('')}<div class="btns" style="margin-top:6px"><button class="btn" data-go="starter-ok" ${starterSel?'':'disabled'}>このデッキで始める</button><button class="btn ghost" data-go="title">タイトルへ戻る</button></div><p class="note">札をタップすると、くわしい説明が出ます。</p></div>`);
}
function startRun(){
 const s=STARTERS.find(x=>x.id===starterSel); if(!s) return;
 RUN={floor:0,map:null,pos:null,path:[],deck:s.deck.slice(),charms:[],charmOpts:null,pins:[],foe:null,kind:null,ev:null,lastEv:null,warm:false,found:[]};
 newFloor(); showMap();
}
// 続きのデータを消して、はじめから（設定で確認をオフにしていても、ここだけは必ず確認する）
function askRestart(){ UI.confirm={title:'はじめから遊ぶ？',sub:'今の続きのデータは消えます',fn:()=>{ clearRun(); newRun(); },ok:'はじめから'}; renderModal(); }
// マップ画面は map.js

/* ---------- ランの途中でやめる（メニューから） ---------- */
// 中断：セーブを残してタイトルへ（戦いの途中なら、次はその戦いの最初から）
function suspendRun(){
 const sub=G&&UI.mode!=='review'?'「つづきから」で再開できます。この戦いは最初からやり直しになります':'「つづきから」で、ここから再開できます';
 UI.confirm={title:'中断してタイトルへ？',sub,fn:()=>leaveRun(true),ok:'中断する'}; render();
}
// あきらめる：セーブを消してタイトルへ（設定で確認をオフにしていても、必ず確認する）
function quitRun(){ UI.confirm={title:'このランをやめる？',sub:'今の進み具合は消えて、タイトルに戻ります',fn:()=>leaveRun(false),ok:'やめる'}; render(); }
function leaveRun(keep){
 BID++; UI.res=null; UI.data=null; clearFx();
 if(!keep) clearRun();
 showTitle();
}

/* ---------- デッキ編成（固定する札を選ぶ） ---------- */
function showDeckEdit(){
 const pins=RUN.pins,full=pins.length>=PIN_MAX;
 const rows=RUN.deck.map((id,i)=>({id,i})).sort((x,y)=>C[x.id].p-C[y.id].p||x.i-y.i);
 showScreen(`<div class="wrap"><h2>デッキ編成</h2><p class="lead">戦いでは、デッキから${deckSize()}枚を使います。固定した札（最大${PIN_MAX}枚）は必ず入り、残りはランダムで選ばれます。</p>${RUN.deck.length<=deckSize()?'<p class="hint">今はデッキの札が少ないので、毎回すべての札を使います。札が増えると、固定が効いてきます。</p>':''}<p class="pc">固定 ${pins.length} / ${PIN_MAX}</p><ul class="dl">${rows.map(({id,i})=>{const d=C[id],on=pins.includes(i);return `<li>${cardHTML(def(id),on?'pin':'',true)}<div class="dt"><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p>${d.fx?`<p>${fxText(d.fx)}</p>`:''}</div><button class="btn pinb${on?'':' ghost'}" data-pin="${i}" aria-pressed="${on}" ${!on&&full?'disabled':''}>${on?'固定中':'固定する'}</button></li>`;}).join('')}</ul><div class="btns"><button class="btn" data-go="map">マップへ戻る</button></div></div>`);
}
function togglePin(i){
 const p=RUN.pins,k=p.indexOf(i);
 if(k>=0) p.splice(k,1); else if(p.length<PIN_MAX) p.push(i);
 saveRun('map');
 const y=scr.scrollTop; showDeckEdit(); scr.scrollTop=y;
}
// 戦いで使う札の枚数（福の神の小判があれば1枚多い）
const deckSize=()=>charmOn('koban')?11:10;
// 固定した札＋残りからランダムで、deckSize 枚を選ぶ
function battleDeck(){
 const all=RUN.deck.map((_,i)=>i);
 const pins=(RUN.pins||[]).filter(i=>i<RUN.deck.length).slice(0,PIN_MAX);
 const rest=shuffle(all.filter(i=>!pins.includes(i)));
 return shuffle([...pins,...rest].slice(0,deckSize()).map(i=>RUN.deck[i]));
}

// saved＝セーブから再開するときの、戦いの始まりの状態（山札の順番と先攻）
// 戦いの途中はセーブできないので、閉じたらその戦いを同じ配り方で最初からやり直す
function startBattle(saved){
 const st=FOES[RUN.foe];
 uid=0; UI.menu=null;
 const b=saved||{turn:charmOn('taiko')||Math.random()<0.5?'p':'e',pDeck:battleDeck(),eDeck:shuffle(st.deck.slice())};
 const pl=3+(RUN.warm?1:0),pb=2;
 saveRun('battle',{turn:b.turn,pDeck:b.pDeck.slice(),eDeck:b.eDeck.slice()});
 // rest＝デッキのうち、この戦いでは使わない札
 const rest=RUN.deck.slice();
 for(const id of b.pDeck){ const i=rest.indexOf(id); if(i>=0) rest.splice(i,1); }
 // warm＝茶屋のぬくもりでライフが1多い。ライフが減ったら消える（core.js の hurt）
 G={rest,turn:b.turn,over:false,loser:null,msg:'',log:[],pend:null,atk:null,hit:null,res:null,burst:null,flash:null,eg:st.g,
  p:{key:'p',name:'あなた',size:b.pDeck.length,life:pl,max:pl,warm:RUN.warm,bugs:pb,bmax:pb,deck:b.pDeck.slice(),hand:[],field:[],disc:[],gone:[]},
  e:{key:'e',name:st.name,life:st.life,max:st.life,bugs:st.bugs,bmax:st.bugs,deck:b.eDeck.slice(),hand:[],field:[],disc:[],gone:[]}};
 refill(G.p); refill(G.e);
 hideScreen();
 UI.mode='wait';
 say(`${saved?'（続きから）':''}${RUN.floor+1}階・${NODE[RUN.kind].n}：${st.name}との勝負！先攻は${nm(G.turn)}`);
 render();
 // ボス戦は、名前が大きく出おわってから始める。
 const ms=RUN.kind==='boss'?bossIntro(st.name,`${RUN.floor+1}階のぬし`):0;
 wait(Math.max(1300,ms)).then(battleLoop);
}

/* ---------- 報酬とお守り ---------- */
// ザコ戦・エリート：普通の札から3枚（1枚えらぶ）。ボス：変わり札が1枚だけ（rnd.js）
// エリートと1・2階のボスは、そのあと呪文を唱えて、お守りを1つ選べる
const pickRewardOpts=()=>shuffle(Object.keys(C)).slice(0,3);
const makeReward=kind=>kind==='boss'?[rollCard(kind)]:pickRewardOpts();
const RARE_LEAD={boss:'ボスが、強い力を宿した札を落とした！',last:'最後のぬしが消えたあとに、強い力を宿した札が残されていた！',event:'札をめくると、妖しい光とともに姿をあらわした。',prank:'座敷童子は笑いながら消えた。手もとの札が、妖しい光をおびている！',shrine:'呪文にこたえて祠の扉がひらき、中から札があらわれた！'};
// opts＝先に決めておいた札（なければここで選ぶ）
function showReward(opts){
 G=null;
 rewardOpts=opts||makeReward(RUN.kind); rewardSel=null;
 saveRun('reward');
 drawReward();
 if(isJack(rewardOpts[0])) jackpot();
}
// 勝ったときの場を見るボタン（報酬の画面の下）。古いセーブから再開したときは写しがないので出さない
const reviewHTML=()=>lastG?`<div class="rvw"><p>決着：${winWhy(lastG)}</p><button class="btn ghost" data-go="review">勝ったときの場と記録を見る</button></div>`:'';
// 決着したときの場を、対戦の画面で見返す（見るだけ。札をタップすると説明が出る）
function openReview(){ if(!lastG) return; G=lastG; hideScreen(); UI.mode='review'; UI.data=null; render(); }
function closeReview(){ G=null; drawReward(); }
function drawReward(){
 // 変わり札は1枚だけなので、選ばせずにそのまま見せる
 if(isRnd(rewardOpts[0])){
  rewardSel=rewardOpts[0];
  return showScreen(`<div class="wrap">${rareHTML(rewardSel,RUN.cleared?RARE_LEAD.last:RARE_LEAD.boss)}<div class="btns"><button class="btn" data-go="take">この札をもらう</button><button class="btn ghost" data-go="skip">もらわない</button></div>${reviewHTML()}</div>`,'win');
 }
 showScreen(`<div class="wrap"><h2>札をひとつ選ぶ</h2><p class="lead">勝利のごほうび。選んだ札がデッキに加わります。</p><div class="picks">${rewardOpts.map(id=>{const d=C[id];return `<button class="pick${rewardSel===id?' on':''}" data-pick="${id}" aria-pressed="${rewardSel===id}">${cardHTML(def(id),'big',true)}<small>${d.k.length?d.k.join('・')+'<br>':''}${d.fx?fxText(d.fx):(d.k.length?'':'効果なし')}</small></button>`;}).join('')}</div><div class="btns"><button class="btn" data-go="take" ${rewardSel?'':'disabled'}>この札を加える</button><button class="btn ghost" data-go="skip">加えない</button></div>${reviewHTML()}</div>`,'win');
}
// 変わり札を1枚、大きく見せる（ごほうび・「？」マス・祠で共通）
function rareHTML(id,lead){
 return `<div class="rare${isJack(id)?' jk':''}"><div class="pn"><h2>${isJack(id)?'大当たり！':'変わり札'}</h2><p class="lead">${lead}</p></div>${zoomCardHTML(def(id))}<div class="pn"><h3>${C[id].n}</h3><div class="sx look">${infoHTML(def(id),true)}</div></div></div>`;
}
// 裏向きの変わり札（「？」マス）。札かボタンを押すとめくれる
function rareBackHTML(lead,go){
 return `<div class="rare"><div class="pn"><h2>裏向きの札</h2><p class="lead">${lead}</p></div><div class="zw"><button class="cd big rnd back" data-go="${go}" aria-label="裏向きの札をめくる">？</button></div></div>`;
}
// 最後のボスのあとは、これで旅がおわり（結果の画面へ）
function afterReward(){ if(RUN.cleared) showEnd(true); else if(CHANT_AFTER.includes(RUN.kind)) startChant(); else afterChant(); }
// 呪文を唱えおわったら（唱えない戦いのあとは、すぐに）、お守りかマップへ
function afterChant(){ if(RUN.charmOpts){ charmSel=charmDrop=null; saveRun('charm'); drawCharm(); } else showMap(); }
// お守りの候補：まだ持っていないものから CHARM_PICKS 個（全部持っていれば null）
function rollCharms(){ const l=shuffle(CHARMS.map(x=>x.id).filter(id=>!charmOn(id))).slice(0,CHARM_PICKS); return l.length?l:null; }
const charmRow=(id,key,on)=>{ const r=CHARMS.find(x=>x.id===id); return `<button class="rel${on?' on':''}" data-${key}="${id}" aria-pressed="${on}"><span class="seal">${charmIcon(id)}</span><span><b>${r.n}</b><span>${r.d}</span></span></button>`; };
// お守りを選ぶ画面。もう CHARM_MAX 個持っていたら、手放すものも選んで入れ替える
function drawCharm(){
 const full=RUN.charms.length>=CHARM_MAX,ok=charmSel&&(!full||charmDrop),y=scr.scrollTop;
 showScreen(`<div class="wrap"><h2>お守りをひとつ</h2><p class="lead">強い妖怪を倒したしるしに、お守りを1つ選べます。持てるのは${CHARM_MAX}つまで。旅が終わるまで、戦いのたびに効きます。</p>${RUN.charmOpts.map(id=>charmRow(id,'charm',charmSel===id)).join('')}${full?`<h3>手放すお守り</h3><p class="lead">もう${CHARM_MAX}つ持っています。入れ替えるなら、手放すほうを選んでください。</p>${RUN.charms.map(id=>charmRow(id,'drop',charmDrop===id)).join('')}`:''}<div class="btns" style="margin-top:6px"><button class="btn" data-go="charm-ok" ${ok?'':'disabled'}>${full?'入れ替える':'このお守りを持っていく'}</button><button class="btn ghost" data-go="charm-no">もらわない</button></div></div>`,'win');
 scr.scrollTop=y;
}
function takeCharm(){
 if(!charmSel) return;
 if(RUN.charms.length>=CHARM_MAX){ if(!charmDrop) return; RUN.charms=RUN.charms.filter(x=>x!==charmDrop); }
 RUN.charms.push(charmSel); endCharm();
}
function endCharm(){ RUN.charmOpts=null; showMap(); }

function showEnd(win){
 G=null; RUN.done=true; // 旅は終わり（右上のアイコンを消す）
 clearRun();
 showScreen(`<div class="ttl"><p class="big-r">${win?'百鬼踏破':'敗北'}</p><p class="sub">${win?`${FLOORS}つの階をすべて踏破した！`:`${RUN.floor+1}階で${FOES[RUN.foe].name}に敗れた…`}</p><p class="sub">デッキ ${RUN.deck.length-(RUN.prize?1:0)}枚で挑戦</p>${win&&RUN.prize?`<p class="sub">最後に手に入れた変わり札</p>${zoomCardHTML(def(RUN.prize))}`:''}${spellListHTML()}<div class="btns"><button class="btn" data-go="new">もう一度あそぶ</button><button class="btn ghost" data-go="title">タイトルへ</button></div></div>`);
}
