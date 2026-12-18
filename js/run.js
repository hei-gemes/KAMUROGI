// ローグライトの流れ：タイトル、マップ、デッキ編成、報酬、お守り、結果画面
'use strict';

const scr=$('#scr');
function showScreen(html){
 UI.mode='none'; UI.sel=null; UI.info=null; UI.menu=null; UI.confirm=null; UI.peek=false;
 $('#sheet').classList.remove('on');
 $('#fxl').innerHTML=''; $('#fxl').dataset.t='';
 scr.innerHTML=html; scr.classList.add('on'); scr.scrollTop=0;
 renderModal();
}
function hideScreen(){ scr.classList.remove('on'); scr.innerHTML=''; }
const def=id=>({u:0,id,ex:false,t:0});

function showTitle(){
 G=null;
 const s=loadRun();
 // セーブがあれば「つづきから」を出す。「はじめから」は続きのデータを消すので、確認してから
 const btns=s?`<button class="btn" data-go="cont">つづきから</button><button class="btn ghost" data-go="restart">はじめから</button>`:`<button class="btn" data-go="new">はじめる</button>`;
 const info=s?`<p class="sv">前回の続き：${saveLabel(s)}</p>`:'';
 showScreen(`<div class="ttl"><h1>あやかし札</h1><p class="sub">憑依カードバトル　デモ版</p><div class="fan"><div class="moon"></div>${cardHTML(def('kitsune'),'big',true)}${cardHTML(def('orochi'),'big',true)}${cardHTML(def('kappa'),'big',true)}</div>${info}<div class="btns">${btns}<button class="btn ghost" data-a="menu" data-t="rules">あそびかた</button></div><p class="note">デモ版：カードの数値はすべて仮のものです<br>進み具合は、このブラウザに自動でセーブされます</p></div>`);
}
// はじめる → まずデッキを3つから選ぶ（選ぶまではセーブしない）
function newRun(){ G=null; RUN=null; starterSel=null; drawStarter(); }
function drawStarter(){
 showScreen(`<div class="wrap"><h2>デッキを選ぶ</h2><p class="lead">最初の10枚を選ぼう。戦い方がそれぞれ違います。勝つたびに札が増えていきます。</p>${STARTERS.map(s=>{const on=starterSel===s.id,ids=s.deck.slice().sort((a,b)=>C[a].p-C[b].p);return `<div class="sdk${on?' on':''}" data-starter="${s.id}" role="button" tabindex="0" aria-pressed="${on}"><div class="sdh"><span class="seal">${s.g}</span><div><b>${s.n}</b><p>${s.d}</p></div></div>${on?`<p class="tip">${s.tip}</p>`:''}<div class="strip">${ids.map(id=>cardHTML(def(id),'',true)).join('')}</div></div>`;}).join('')}<div class="btns" style="margin-top:6px"><button class="btn" data-go="starter-ok" ${starterSel?'':'disabled'}>このデッキで始める</button><button class="btn ghost" data-go="title">タイトルへ戻る</button></div><p class="note">札のくわしい説明は「あそびかた」の札一覧で見られます。</p></div>`);
}
function startRun(){
 const s=STARTERS.find(x=>x.id===starterSel); if(!s) return;
 RUN={stage:0,deck:s.deck.slice(),relic:null,pins:[]};
 showMap();
}
// 続きのデータを消して、はじめから（設定で確認をオフにしていても、ここだけは必ず確認する）
function askRestart(){ UI.confirm={title:'はじめから遊ぶ？',sub:'今の続きのデータは消えます',fn:()=>{ clearRun(); newRun(); },ok:'はじめから'}; renderModal(); }

function showMap(){
 G=null;
 saveRun('map');
 const nodes=STAGES.map((st,i)=>{
  const state=i<RUN.stage?'done':i===RUN.stage?'now':'next';
  const tag=state==='done'?'突破':state==='now'?'次の戦い':'';
  return `<li class="node ${state}"><span class="seal">${st.g}</span><div><h3>${i+1}戦目　${st.name}</h3><p>${st.foe}・${st.desc}</p></div><span class="tag">${tag}</span></li>`;
 }).reverse().join('');
 const relic=RUN.relic?RELICS.find(r=>r.id===RUN.relic):null;
 const strip=RUN.deck.map((id,i)=>cardHTML(def(id),RUN.pins.includes(i)?'pin':'',true)).join('');
 showScreen(`<div class="wrap"><h2>百鬼の道</h2><p class="lead">3つの戦いを勝ち抜こう。勝つたびに札を1枚選んで、デッキに加えられる。</p><ol class="route">${nodes}</ol><div class="mine"><span>デッキ ${RUN.deck.length}枚</span><span>固定 ${RUN.pins.length}/${PIN_MAX}</span>${relic?`<span>お守り：${relic.n}（${relic.d}）</span>`:''}</div><div class="strip">${strip}</div><div class="btns"><button class="btn" data-go="fight">${STAGES[RUN.stage].name}へ挑む</button><button class="btn ghost" data-go="edit">デッキ編成</button><button class="btn ghost" data-a="menu" data-t="rules">あそびかた</button></div><p class="note">戦いでは、デッキから10枚を使います。固定した札は必ず入り、残りはランダムです。</p></div>`);
}

/* ---------- デッキ編成（固定する札を選ぶ） ---------- */
function showDeckEdit(){
 const pins=RUN.pins,full=pins.length>=PIN_MAX;
 const rows=RUN.deck.map((id,i)=>({id,i})).sort((x,y)=>C[x.id].p-C[y.id].p||x.i-y.i);
 showScreen(`<div class="wrap"><h2>デッキ編成</h2><p class="lead">戦いでは、デッキから10枚を使います。固定した札（最大${PIN_MAX}枚）は必ず入り、残りはランダムで選ばれます。</p>${RUN.deck.length<=10?'<p class="hint">今はデッキが10枚なので、毎回すべての札を使います。札が増えると、固定が効いてきます。</p>':''}<p class="pc">固定 ${pins.length} / ${PIN_MAX}</p><ul class="dl">${rows.map(({id,i})=>{const d=C[id],on=pins.includes(i);return `<li>${cardHTML(def(id),on?'pin':'',true)}<div class="dt"><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p>${d.fx?`<p>${fxText(d.fx)}</p>`:''}</div><button class="btn pinb${on?'':' ghost'}" data-pin="${i}" aria-pressed="${on}" ${!on&&full?'disabled':''}>${on?'固定中':'固定する'}</button></li>`;}).join('')}</ul><div class="btns"><button class="btn" data-go="map">マップへ戻る</button></div></div>`);
}
function togglePin(i){
 const p=RUN.pins,k=p.indexOf(i);
 if(k>=0) p.splice(k,1); else if(p.length<PIN_MAX) p.push(i);
 saveRun('map');
 const y=scr.scrollTop; showDeckEdit(); scr.scrollTop=y;
}
// 固定した札＋残りからランダムで、10枚を選ぶ
function battleDeck(){
 const all=RUN.deck.map((_,i)=>i);
 const pins=(RUN.pins||[]).filter(i=>i<RUN.deck.length).slice(0,PIN_MAX);
 const rest=shuffle(all.filter(i=>!pins.includes(i)));
 return shuffle([...pins,...rest].slice(0,10).map(i=>RUN.deck[i]));
}

// saved＝セーブから再開するときの、戦いの始まりの状態（山札の順番と先攻）
// 戦いの途中はセーブできないので、閉じたらその戦いを同じ配り方で最初からやり直す
function startBattle(saved){
 const st=STAGES[RUN.stage];
 uid=0;
 const pl=RUN.relic==='magatama'?4:3,pb=RUN.relic==='kitsunemen'?3:2;
 const b=saved||{turn:Math.random()<0.5?'p':'e',pDeck:battleDeck(),eDeck:shuffle(st.deck.slice())};
 saveRun('battle',{turn:b.turn,pDeck:b.pDeck.slice(),eDeck:b.eDeck.slice()});
 G={turn:b.turn,over:false,loser:null,msg:'',log:[],pend:null,atk:null,hit:null,res:null,burst:null,flash:null,eg:st.g,
  p:{key:'p',name:'あなた',life:pl,max:pl,bugs:pb,bmax:pb,deck:b.pDeck.slice(),hand:[],field:[],disc:[],gone:[]},
  e:{key:'e',name:st.foe,life:st.life,max:st.life,bugs:st.bugs,bmax:st.bugs,deck:b.eDeck.slice(),hand:[],field:[],disc:[],gone:[]}};
 refill(G.p); refill(G.e);
 hideScreen();
 UI.mode='wait';
 say(`${saved?'（続きから）':''}${st.name}：${st.foe}との勝負！先攻は${nm(G.turn)}`);
 render();
 setTimeout(battleLoop,window.__fast?0:1300);
}

/* ---------- 報酬とお守り ---------- */
const pickRewardOpts=()=>shuffle(Object.keys(C)).slice(0,3);
// opts＝先に決めておいた3枚（なければここで選ぶ）
function showReward(opts){
 G=null;
 rewardOpts=opts||pickRewardOpts(); rewardSel=null;
 saveRun('reward');
 drawReward();
}
function drawReward(){
 showScreen(`<div class="wrap"><h2>札をひとつ選ぶ</h2><p class="lead">勝利のごほうび。選んだ札がデッキに加わります。</p><div class="picks">${rewardOpts.map(id=>{const d=C[id];return `<button class="pick${rewardSel===id?' on':''}" data-pick="${id}" aria-pressed="${rewardSel===id}">${cardHTML(def(id),'big',true)}<small>${d.k.length?d.k.join('・')+'<br>':''}${d.fx?fxText(d.fx):(d.k.length?'':'効果なし')}</small></button>`;}).join('')}</div><div class="btns"><button class="btn" data-go="take" ${rewardSel?'':'disabled'}>この札を加える</button><button class="btn ghost" data-go="skip">加えない</button></div></div>`);
}
function afterReward(){ if(RUN.stage===2&&!RUN.relic){ relicSel=null; saveRun('relic'); drawRelic(); } else showMap(); }
function drawRelic(){
 showScreen(`<div class="wrap"><h2>お守りをひとつ</h2><p class="lead">ボス戦の前に、お守りを1つ持っていけます。</p>${RELICS.map(r=>`<button class="rel${relicSel===r.id?' on':''}" data-relic="${r.id}" aria-pressed="${relicSel===r.id}"><span class="seal">${r.g}</span><span><b>${r.n}</b><span>${r.d}</span></span></button>`).join('')}<div class="btns" style="margin-top:6px"><button class="btn" data-go="relic-ok" ${relicSel?'':'disabled'}>このお守りを持っていく</button></div></div>`);
}

function showEnd(win){
 G=null;
 clearRun();
 showScreen(`<div class="ttl"><p class="big-r">${win?'百鬼踏破':'敗北'}</p><p class="sub">${win?'3つの戦いをすべて勝ち抜いた！':`${STAGES[RUN.stage].name}で力尽きた…`}</p><p class="sub">デッキ ${RUN.deck.length}枚で挑戦</p><div class="btns"><button class="btn" data-go="new">もう一度あそぶ</button><button class="btn ghost" data-go="title">タイトルへ</button></div></div>`);
}
