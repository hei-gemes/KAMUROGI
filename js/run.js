// ローグライトの流れ：タイトル、戦いの開始、報酬、お守り、結果画面（マップは map.js）
'use strict';

const scr=$('#scr');
// bg＝背景の絵のクラス。何も書かなければ、どの画面にも合う汎用の絵（組紐と紅葉）。'pic ◯'＝タイトル・全クリア・敗北の絵、'win'＝戦いに勝ったあと（報酬・呪文・お守り）のしめ縄の絵、'evbg ev-◯'＝「？」マスのできごとの絵
function showScreen(html,bg='pic cmn'){
 shutPick();
 UI.mode='none'; UI.sel=null; UI.info=null; UI.menu=null; UI.confirm=null; UI.peek=false; UI.look=null; UI.zoom=null; UI.learn=null;
 $('#sheet').classList.remove('on');
 $('#fxl').innerHTML=''; $('#fxl').dataset.t='';
 scr.innerHTML=html; scr.className='on '+bg; scr.scrollTop=0;
 renderModal();
}
function hideScreen(){ shutPick(); scr.classList.remove('on'); scr.innerHTML=''; }
/* ---------- 3枚から1枚選ぶところ（勝ったあと・無限夜行の10戦目） ---------- */
// 札にさわると、戦いのときと同じ説明（#sheet）が下から出て、大きな札とくわしい説明を見てから決められる
// attr＝押したときの印（'pick="' か 'step="id:'）
const picksHTML=(ids,sel,attr)=>`<div class="picks">${ids.map(id=>{ const d=C[id],on=sel===id; return `<button class="pick${on?' on':''}" data-${attr}${id}" aria-pressed="${on}">${cardHTML(def(id),'big',true)}<small>${d.k.length?d.k.join('・')+'<br>':''}${d.fx?fxText(d.fx):(d.k.length?'':'効果なし')}</small></button>`; }).join('')}</div><p class="note pkn">札をタップすると、大きく見られます。</p>`;
// go＝「この札を加える」を押したときの行き先。id がなければ何も出さない
function pickSheet(id,go){
 if(!id) return;
 const s=$('#sheet');
 s.innerHTML=`${zoomCardHTML(def(id))}<div class="sx"><h3>${C[id].n}</h3>${infoHTML(def(id),true)}<div class="btns"><button class="btn" data-go="${go}">この札を加える</button><button class="btn ghost" data-go="pick-no">閉じる</button></div></div>`;
 s.classList.remove('up'); s.classList.add('pk','on'); s.scrollTop=0;
}
const shutPick=()=>$('#sheet').classList.remove('pk','on');
// 選ぶのをやめる（閉じる・外側をタップ）
function dropPick(){
 const y=scr.scrollTop;
 if(RUN.yako&&RUN.yako.q.length&&RUN.yako.q[0].k==='pick'&&stepSel.id){ stepSel={}; drawStep(); } else { rewardSel=null; drawReward(); }
 scr.scrollTop=y;
}
const def=id=>({u:0,id,ex:false,t:0});

function showTitle(){
 G=null; RUN=null;
 const s=loadRun();
 // セーブがあれば「つづきから」を出す。「はじめから」は続きのデータを消すので、確認してから
 const btns=s?`<button class="btn" data-go="cont">つづきから</button><button class="btn ghost" data-go="restart">はじめから</button>`:`<button class="btn" data-go="new">はじめる</button>`;
 const best=yakoBest(),info=(s?`<p class="sv">前回の続き：${saveLabel(s)}</p>`:'')+(best?`<p class="sv">無限夜行 最高記録：${best}戦目</p>`:'');
 showScreen(`<div class="ttl"><div class="hd"><h1>あやかし札</h1><p class="sub">憑依カードバトル　デモ版</p></div>${info}<div class="btns">${btns}<button class="btn ghost" data-a="menu" data-t="rules">あそびかた</button>${zukanBtn()}${best?'<button class="btn ghost" data-a="menu" data-t="rules" data-p="last">無限夜行の褒美</button>':''}</div><p class="note">デモ版：カードの数値はすべて仮のものです<br>進み具合は、このブラウザに自動でセーブされます</p></div>`,'pic top');
}
// はじめる → まずデッキを3つから選ぶ（選ぶまではセーブしない）
function newRun(){ G=null; RUN=null; starterSel=null; drawStarter(); }
function drawStarter(){
 showScreen(`<div class="wrap"><h2>デッキを選ぶ</h2><p class="lead">最初の10枚を選ぼう。戦い方がそれぞれ違います。勝つたびに札が増えていきます。</p>${STARTERS.map(s=>{const on=starterSel===s.id,ids=s.deck.slice().sort((a,b)=>C[a].p-C[b].p);return `<div class="sdk${on?' on':''}" data-starter="${s.id}" role="button" tabindex="0" aria-pressed="${on}"><div class="sdh"><span class="seal">${s.g}</span><div><b>${s.n}</b><p>${s.d}</p></div></div>${on?`<p class="tip">${s.tip}</p>`:''}<div class="strip">${ids.map(id=>`<button class="mc" data-look="${id}" aria-label="${C[id].n}のくわしい説明">${cardHTML(def(id),'',true)}</button>`).join('')}</div></div>`;}).join('')}<div class="btns" style="margin-top:6px"><button class="btn" data-go="starter-ok" ${starterSel?'':'disabled'}>このデッキで始める</button><button class="btn ghost" data-go="title">タイトルへ戻る</button></div><p class="note">札をタップすると、くわしい説明が出ます。</p></div>`);
}
function startRun(){
 const s=STARTERS.find(x=>x.id===starterSel); if(!s) return;
 RUN={floor:0,map:null,pos:null,path:[],deck:s.deck.slice(),charms:[],charmOpts:null,slot:false,carry:false,pins:[],foe:null,met:[],job:null,jobs:[],guests:[],kind:null,yako:null,ev:null,lastEv:null,warm:false,found:[]};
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
function quitRun(){
 // 無限夜行では、ここまでの成果（呪文の一覧）を見てから終わる
 if(RUN.yako){ UI.confirm={title:'無限夜行を終える？',sub:'ここで旅は終わりになり、手に入れた呪文の一覧が出ます',fn:()=>{ BID++; UI.res=null; UI.data=null; clearFx(); showYakoEnd(true,true); },ok:'終える'}; return render(); }
 UI.confirm={title:'このランをやめる？',sub:'今の進み具合は消えて、タイトルに戻ります',fn:()=>leaveRun(false),ok:'やめる'}; render();
}
function leaveRun(keep){
 BID++; UI.res=null; UI.data=null; clearFx();
 if(!keep) clearRun();
 showTitle();
}

/* ---------- 戦いのデッキ（必ず入れる札は、神社で決める。map.js） ---------- */
// 戦いで使う札の枚数（福の神の小判があれば1枚多い）
const deckSize=()=>charmOn('koban')?11:10;
// 神社で固定した札（RUN.pins）＋残りからランダムで、deckSize 枚を選ぶ
function battleDeck(){
 const all=RUN.deck.map((_,i)=>i);
 const pins=(RUN.pins||[]).filter(i=>i<RUN.deck.length).slice(0,pinMax());
 const rest=shuffle(all.filter(i=>!pins.includes(i)));
 return shuffle([...pins,...rest].slice(0,deckSize()).map(i=>RUN.deck[i]));
}

// 今の敵の名前と、短い物語の文。ザコは「面の肩書き」（肩書きのない古いセーブは、旅人にする）
function foeWho(){
 const f=FOES[RUN.foe],j=JOBS[RUN.job]||JOBS.tabibito,q=f.mask&&GUESTS[RUN.job];
 return q?{name:q.n,tale:q.t,g:q.g}:f.mask?{name:`${f.mask}の${j.n}`,tale:j.t}:{name:f.name,tale:f.desc+'。'};
}
// 戦いの始まりの状態（G）を作って、セーブする
function setupBattle(saved){
 const st=FOES[RUN.foe],who=foeWho(),y=RUN.yako&&yakoPower(RUN.kind,RUN.yako.n);
 uid=0;
 const b=saved||{turn:tatariN('first')?'e':charmOn('taiko')||Math.random()<0.5?'p':'e',pDeck:battleDeck(),eDeck:shuffle(y?yakoDeck(st.deck,y):st.deck.slice())};
 // carry＝前の戦いで残した憑依（人魂の瓢箪）。手放していたら引き継がない
 const carry=!!RUN.carry&&charmOn('hyotan'),pl=3-tatariN('mylife')+(RUN.warm?1:0)+(charmOn('uroko')?2:0),pb=2-tatariN('mybug')+(carry?1:0)+(charmOn('koro')?1:0);
 const el=y?y.life:st.life,eb=Math.max(0,(y?y.bugs:st.bugs)-(charmOn('kagami')?1:0));
 saveRun('battle',{turn:b.turn,pDeck:b.pDeck.slice(),eDeck:b.eDeck.slice()});
 // rest＝デッキのうち、この戦いでは使わない札
 const rest=RUN.deck.slice();
 for(const id of b.pDeck){ const i=rest.indexOf(id); if(i>=0) rest.splice(i,1); }
 // warm＝茶屋のぬくもりでライフが1多い。ライフが減ったら消える（core.js の hurt）
 G={rest,turn:b.turn,over:false,loser:null,msg:'',log:[],pend:null,atk:null,hit:null,res:null,burst:null,flash:null,eg:who.g||st.g,
  p:{key:'p',name:'あなた',size:b.pDeck.length,life:pl,max:pl,up:charmOn('chochin')?1:0,warm:RUN.warm,carry,bugs:pb,bmax:pb,deck:b.pDeck.slice(),hand:[],field:[],disc:[],gone:[]},
  e:{key:'e',name:who.name,tale:who.tale,life:el,max:el,bugs:eb,bmax:eb,up:y?y.up:0,deck:b.eDeck.slice(),hand:[],field:[],disc:[],gone:[]}};
 refill(G.p); refill(G.e);
 if(charmOn('uchiwa')){
  // 山札は混ざっているので、手札の後ろから捨ててもランダムと同じ（続きから始めても、同じ札が捨てられる）
  const out=G.e.hand.splice(-2);
  out.forEach(c=>toDisc('e',c)); refill(G.e);
  say(`お守り「天狗の団扇」：相手は${out.map(c=>`「${C[c.id].n}」`).join('')}を捨てた`);
 }
 if(y) yakoRecord(yakoNo());
 meetFoe();
 return b;
}
// saved＝セーブから再開するときの、戦いの始まりの状態（山札の順番と先攻）
// 戦いの途中はセーブできないので、閉じたらその戦いを同じ配り方で最初からやり直す
function startBattle(saved){
 const who=foeWho();
 UI.menu=null;
 const b=setupBattle(saved),carry=G.p.carry;
 hideScreen();
 UI.mode='wait';
 if(carry) say('お守り「人魂の瓢箪」：この戦いは、憑依が1回多い');
 if(G.e.up) say(`夜が深まり、相手の札はすべてパワー+${G.e.up}`);
 say(`${saved?'（続きから）':''}${RUN.yako?`${yakoNo()}戦目、`:''}${who.name}との勝負！先攻は${nm(G.turn)}`);
 render();
 // ボス戦は、名前が大きく出おわってから始める
 const ms=RUN.kind==='boss'?bossIntro(who.name,RUN.yako?`${yakoNo()}戦目のヌシ`:`${RUN.floor+1}階のヌシ`):0;
 wait(Math.max(1300,ms)).then(battleLoop);
}

/* ---------- 報酬とお守り ---------- */
// ザコ戦・エリート：普通の札から3枚（1枚えらぶ）。ボス：変わり札が1枚だけ（rnd.js）
// エリートと1・2階のボスは、そのあと呪文を唱えて、お守りを1つ選べる
const pickRewardOpts=()=>shuffle(Object.keys(C)).slice(0,3);
const makeReward=kind=>kind==='boss'?[rollCard(kind)]:pickRewardOpts();
const RARE_LEAD={boss:'ヌシが、強い力を宿した札を落とした。',last:'最後のヌシの面が割れ、強い力を宿した札が残されていた。',event:'札をめくると、妖しい光とともに姿をあらわした。',prank:'座敷童子は笑いながら消えた。手もとの札が、妖しい光をおびている。',shrine:'呪文にこたえて祠の扉がひらき、中から札があらわれた。'};
// opts＝先に決めておいた札（なければここで選ぶ）
function showReward(opts){
 G=null;
 rewardOpts=opts||makeReward(RUN.kind); rewardSel=null;
 saveRun('reward');
 drawReward();
 if(rewardOpts.length===1) gotFx(rewardOpts[0]);
}
// 勝ったときの場を見るボタン（報酬の画面の下）。古いセーブから再開したときは写しがないので出さない
const reviewHTML=()=>lastG?`<div class="rvw"><p>決着：${endWhy(lastG)}</p><button class="btn ghost" data-go="review">勝ったときの場と記録を見る</button></div>`:'';
// 決着したときの場を、対戦の画面で見返す（見るだけ。札をタップすると説明が出る）
function openReview(){ if(!lastG) return; G=lastG; hideScreen(); UI.mode='review'; UI.data=null; render(); }
// もとの画面へもどる（勝ったときは報酬、負けたときは旅のふりかえり）
function closeReview(){ if(G.res==='win'){ G=null; drawReward(); } else showEnd(false,true); }
function drawReward(){
 // 変わり札は1枚だけなので、選ばせずにそのまま見せる
 if(rewardOpts.length===1){
  rewardSel=rewardOpts[0];
  return showScreen(`<div class="wrap">${rareHTML(rewardSel,RUN.cleared?RARE_LEAD.last:RUN.yako&&RUN.yako.sure?`${RUN.yako.j*YK.jackEvery}戦を越えたしるしに、ヌシが並外れた力の札を残した。`:RARE_LEAD.boss)}<div class="btns"><button class="btn" data-go="take">この札をもらう</button><button class="btn ghost" data-go="skip">もらわない</button></div>${reviewHTML()}</div>`,'win');
 }
 showScreen(`<div class="wrap"><h2>札をひとつ選ぶ</h2><p class="lead">勝ち取った札から1枚を、デッキに加えられる。</p>${picksHTML(rewardOpts,rewardSel,'pick="')}<div class="btns"><button class="btn ghost" data-go="skip">加えない</button></div>${reviewHTML()}</div>`,'win');
 pickSheet(rewardSel,'take');
}
// 変わり札を1枚、大きく見せる（ごほうび・「？」マス・祠で共通）
function rareHTML(id,lead){
 return `<div class="rare ${rankOf(id)}"><div class="pn"><h2>${RANK_N[rankOf(id)]}</h2><p class="lead">${lead}</p></div>${zoomCardHTML(def(id))}<div class="pn"><h3>${C[id].n}</h3><div class="sx look">${infoHTML(def(id),true)}</div></div></div>`;
}
// 裏向きの変わり札（「？」マス）。札かボタンを押すとめくれる
function rareBackHTML(lead,go){
 return `<div class="rare"><div class="pn"><h2>裏向きの札</h2><p class="lead">${lead}</p></div><div class="zw"><button class="cd big rnd back" data-go="${go}" aria-label="裏向きの札をめくる">？</button></div></div>`;
}
// 最後のボスのあとは、これで旅がおわり（結果の画面へ）
function afterReward(){ if(RUN.cleared) showEnd(true); else if(CHANT_AFTER.includes(RUN.kind)) startChant(); else afterChant(); }
// 呪文を唱えおわったら（唱えない戦いのあとは、すぐに）、お守りかマップへ
function afterChant(){ if(RUN.charmOpts){ charmSel=charmDrop=null; saveRun('charm'); drawCharm(); } else goMap(); }
// お守りの候補：まだ持っていないものから CHARM_PICKS 個（全部持っていれば null）
// 無限夜行のお守りは、夜行のあいだだけ候補に入る。strong＝それを先に出す（夜行の入り口とヌシのあと）
function rollCharms(strong){
 const l=shuffle(CHARMS.filter(x=>!charmOn(x.id)&&(RUN.yako||!x.yako)));
 if(strong) l.sort((a,b)=>(b.yako?1:0)-(a.yako?1:0));
 const ids=l.slice(0,CHARM_PICKS).map(x=>x.id);
 return ids.length?ids:null;
}
const charmRow=(id,key,on)=>{ const r=CHARMS.find(x=>x.id===id); return `<button class="rel${on?' on':''}" data-${key}="${id}" aria-pressed="${on}">${charmIcon(id)}<span><b>${r.n}</b><span>${r.d}</span></span></button>`; };
// お守りを選ぶ画面。もう charmMax() 個持っていたら、手放すものも選んで入れ替える
function drawCharm(){
 const full=RUN.charms.length>=charmMax(),ok=charmSel&&(!full||charmDrop),y=scr.scrollTop,gate=!!RUN.yako&&!RUN.yako.n;
 showScreen(`<div class="wrap"><h2>${gate?'夜行のお守り':'お守りをひとつ'}</h2><p class="lead">${gate?'果てのない夜の道へ踏み出すあなたに、強い力を宿したお守りを1つ。無限夜行のあいだは、お守りの枠も1つ増えます。':'強い札使いに勝ったしるしに、お守りを1つ選べます。'}持てるのは${charmMax()}つまで。旅が終わるまで、戦いのたびに効きます。</p>${RUN.charmOpts.map(id=>charmRow(id,'charm',charmSel===id)).join('')}${full?`<h3>手放すお守り</h3><p class="lead">もう${charmMax()}つ持っています。入れ替えるなら、手放すほうを選んでください。</p>${RUN.charms.map(id=>charmRow(id,'drop',charmDrop===id)).join('')}`:''}<div class="btns" style="margin-top:6px"><button class="btn" data-go="charm-ok" ${ok?'':'disabled'}>${full?'入れ替える':'このお守りを持っていく'}</button><button class="btn ghost" data-go="charm-no">もらわない</button></div></div>`,'win');
 scr.scrollTop=y;
}
function takeCharm(){
 if(!charmSel) return;
 if(RUN.charms.length>=charmMax()){ if(!charmDrop) return; RUN.charms=RUN.charms.filter(x=>x!==charmDrop); }
 RUN.charms.push(charmSel);
 RUN.pins=RUN.pins.slice(0,pinMax()); // 縁結びの糸を手放したら、増えた分の固定は外れる
 if(charmSel!=='enmusubi') return endCharm();
 // 縁結びの糸は、もらったその場で固定する札を選べる（神社の画面を使う。map.js の drawPins）
 RUN.charmOpts=null; RUN.ev={k:'jinja',from:'charm',way:'pin',seen:true};
 saveRun('event'); drawEvent();
}
function endCharm(){ RUN.charmOpts=null; goMap(); }

function showEnd(win,list){
 if(RUN.yako) return showYakoEnd(list);
 G=null; RUN.done=true; // 旅は終わり（右上のアイコンを消す）
 // 先に、絵と「百鬼踏破」「敗北」だけを見せる。全クリアは、ここで閉じても呪文をなくさないように、セーブは一覧を出すときに消す（敗北は、決着したときにもう消してある）
 const big=win?'百鬼踏破':'敗北',sub=win?`${FLOORS}つの階をすべて踏破した！`:`${RUN.floor+1}階で${foeWho().name}に敗れた…`,bg=win?'pic clr':'pic los';
 if(!list) return showScreen(`<div class="ttl"><div class="hd"><p class="big-r">${big}</p><p class="sub">${sub}</p></div>${win?'<div class="gate"><p>日が落ちて、道の先に、もうひとつの道があらわれた。負けるまで続く<b>無限夜行</b>。今の山札とお守りのまま挑める。</p><button class="btn yk" data-go="gate">無限夜行へ</button></div>':''}<div class="btns"><button class="btn${win?' ghost':''}" data-go="end-list">${win?'旅を終える':'旅をふりかえる'}</button></div></div>`,bg+' first');
 clearRun();
 showScreen(`<div class="ttl"><div class="hd"><p class="big-r">${big}</p><p class="sub">${sub}</p>${win?'':`<p class="sub">決着：${endWhy(lastG)}</p>`}<p class="sub">デッキ ${RUN.deck.length-(RUN.prize?1:0)}枚で挑戦</p></div>${win&&RUN.prize?`<p class="sub">最後に手に入れた変わり札</p>${zoomCardHTML(def(RUN.prize))}`:''}${spellListHTML()}${win?'':'<button class="btn ghost" data-go="review">負けたときの場と記録を見る</button>'}<div class="btns"><button class="btn" data-go="new">もう一度あそぶ</button>${zukanBtn()}<button class="btn ghost" data-go="title">タイトルへ</button></div></div>`,bg);
}
