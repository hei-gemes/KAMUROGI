// ローグライトの流れ：タイトル、マップ、報酬、お守り、結果画面
'use strict';

/* ---------- ローグライトの流れ ---------- */
const scr=$('#scr');
function showScreen(html){
 UI.modal=null; UI.mode='none'; UI.sel=null; UI.info=null;
 const m=$('#modal'); m.classList.remove('on'); m.innerHTML='';
 $('#sheet').classList.remove('on');
 scr.innerHTML=html; scr.classList.add('on'); scr.scrollTop=0;
}
function hideScreen(){ scr.classList.remove('on'); scr.innerHTML=''; }
const def=id=>({u:0,id,ex:false,t:0});
function showTitle(){
 G=null;
 showScreen(`<div class="ttl"><h1>あやかし札</h1><p class="sub">憑依カードバトル　デモ版</p><div class="fan"><div class="moon"></div>${cardHTML(def('kitsune'),'big',true)}${cardHTML(def('orochi'),'big',true)}${cardHTML(def('kappa'),'big',true)}</div><div class="btns"><button class="btn" data-go="new">はじめる</button><button class="btn ghost" data-a="help">あそびかた</button></div><p class="note">デモ版：カードの数値はすべて仮のものです</p></div>`);
}
function newRun(){ RUN={stage:0,deck:STARTER.slice(),relic:null}; showMap(); }
function showMap(){
 G=null;
 const nodes=STAGES.map((st,i)=>{
  const state=i<RUN.stage?'done':i===RUN.stage?'now':'next';
  const tag=state==='done'?'突破':state==='now'?'次の戦い':'';
  return `<li class="node ${state}"><span class="seal">${st.g}</span><div><h3>${i+1}戦目　${st.name}</h3><p>${st.foe}・${st.desc}</p></div><span class="tag">${tag}</span></li>`;
 }).reverse().join('');
 const relic=RUN.relic?RELICS.find(r=>r.id===RUN.relic):null;
 showScreen(`<div class="wrap"><h2>百鬼の道</h2><p class="lead">3つの戦いを勝ち抜こう。勝つたびに札を1枚選んで、デッキに加えられる。</p><ol class="route">${nodes}</ol><div class="mine"><span>デッキ ${RUN.deck.length}枚</span>${relic?`<span>お守り：${relic.n}（${relic.d}）</span>`:''}</div><div class="strip">${RUN.deck.map(id=>cardHTML(def(id),'',true)).join('')}</div><div class="btns"><button class="btn" data-go="fight">${STAGES[RUN.stage].name}へ挑む</button><button class="btn ghost" data-go="deck">デッキを詳しく見る</button></div><p class="note">デッキが10枚より多いときは、戦いごとにランダムな10枚で戦います。</p></div>`);
}
function deckHTML(){
 const ids=RUN.deck.slice().sort((a,b)=>C[a].p-C[b].p);
 return `<div class="box"><h2>あなたのデッキ</h2><ul class="dl">${ids.map(id=>{const d=C[id];return `<li>${cardHTML(def(id),'',true)}<div><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p>${d.fx?`<p>${fxText(d.fx)}</p>`:''}</div></li>`;}).join('')}</ul><button class="btn" data-a="x">閉じる</button></div>`;
}
function startBattle(){
 const st=STAGES[RUN.stage];
 uid=0;
 const pl=RUN.relic==='magatama'?4:3,pb=RUN.relic==='kitsunemen'?3:2;
 G={turn:Math.random()<0.5?'p':'e',over:false,loser:null,msg:'',log:[],pend:null,atk:null,hit:null,res:null,eg:st.g,
  p:{name:'あなた',life:pl,max:pl,bugs:pb,bmax:pb,deck:shuffle(RUN.deck.slice()).slice(0,10),hand:[],field:[],disc:[]},
  e:{name:st.foe,life:st.life,max:st.life,bugs:st.bugs,bmax:st.bugs,deck:shuffle(st.deck.slice()),hand:[],field:[],disc:[]}};
 refill(G.p); refill(G.e);
 UI.mode='wait'; UI.modal=null;
 hideScreen();
 say(`${st.name}：${st.foe}との勝負！先攻は${nm(G.turn)}`);
 render();
 setTimeout(battleLoop,window.__fast?0:1300);
}
function showReward(){
 G=null;
 rewardOpts=shuffle(Object.keys(C)).slice(0,3); rewardSel=null;
 drawReward();
}
function drawReward(){
 showScreen(`<div class="wrap"><h2>札をひとつ選ぶ</h2><p class="lead">勝利のごほうび。選んだ札がデッキに加わります。</p><div class="picks">${rewardOpts.map(id=>{const d=C[id];return `<button class="pick${rewardSel===id?' on':''}" data-pick="${id}" aria-pressed="${rewardSel===id}">${cardHTML(def(id),'big',true)}<small>${d.k.length?d.k.join('・')+'<br>':''}${d.fx?fxText(d.fx):(d.k.length?'':'効果なし')}</small></button>`;}).join('')}</div><div class="btns"><button class="btn" data-go="take" ${rewardSel?'':'disabled'}>この札を加える</button><button class="btn ghost" data-go="skip">加えない</button></div></div>`);
}
function afterReward(){ if(RUN.stage===2&&!RUN.relic) showRelic(); else showMap(); }
function showRelic(){
 showScreen(`<div class="wrap"><h2>お守りをひとつ</h2><p class="lead">ボス戦の前に、お守りを1つ持っていけます。</p>${RELICS.map(r=>`<button class="rel" data-relic="${r.id}"><span class="seal">${r.g}</span><span><b>${r.n}</b><span>${r.d}</span></span></button>`).join('')}</div>`);
}
function showEnd(win){
 G=null;
 showScreen(`<div class="ttl"><p class="big-r">${win?'百鬼踏破':'敗北'}</p><p class="sub">${win?'3つの戦いをすべて勝ち抜いた！':`${STAGES[RUN.stage].name}で力尽きた…`}</p><p class="sub">デッキ ${RUN.deck.length}枚で挑戦</p><div class="btns"><button class="btn" data-go="new">もう一度あそぶ</button><button class="btn ghost" data-go="title">タイトルへ</button></div></div>`);
}
function rulesHTML(){
 return `<div class="box tx"><h2>あそびかた</h2>
<h3>目的</h3><p>相手のライフを0にしたら勝ち。</p>
<h3>準備</h3><p>ライフ3、憑依2回、山札10枚。手札は5枚で、減ったらすぐ山札から5枚まで引きます。</p>
<h3>手番にできること（どちらか1つ）</h3><ul><li>手札から札を1枚出す</li><li>場の妖怪1体で攻撃する</li></ul>
<h3>憑依（ひょうい）</h3><p>相手が札を出した瞬間に、その札を奪って自分の場に出せます。プレイ効果も奪った側が使います。奪われた側は、すぐにもう1回手番になります。</p>
<h3>攻撃とブロック</h3><p>守る側は1体でブロックするか選べます。しなければライフ-1。ブロックしたらパワーの低い方が破壊、同じなら両方破壊。</p>
<h3>そのほか</h3><ul><li>自分の手番に何もできないと負け</li><li>場に出せるのは最大5体</li><li>札の右上の印：プ＝プレイ（出たとき）、攻＝攻撃したとき、戦＝戦死したとき、常＝いつも</li></ul>
<h3>キーワード</h3><table class="kt">${Object.keys(KW).map(k=>`<tr><td>${KW[k]}　${k}</td><td>${KWD[k]}</td></tr>`).join('')}</table>
<div class="btns" style="margin-top:14px"><button class="btn" data-a="x">閉じる</button></div></div>`;
}
function openModal(html){
 UI.modal=html;
 if(G) render();
 else { const m=$('#modal'); m.innerHTML=html; m.classList.add('on'); }
}
function closeModal(){ UI.modal=null; if(G) render(); else { const m=$('#modal'); m.classList.remove('on'); m.innerHTML=''; } }
