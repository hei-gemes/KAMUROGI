// 無限夜行：3階のヌシに勝ったあとに挑める、終わりのない旅
//   短い夜のマップ（YK.rows マス＋ヌシ）が、負けるまで続く。山札・お守り・固定は、そのまま持っていく
//   RUN.yako＝{s:越えたマップの数, n:夜行で勝った数, best:入る前の最高記録}。null なら、ふつうの旅
//   敵は進むほど強くなる（強さの数字は、このファイルの YK だけ触ればOK）
'use strict';

const YK={
 flat:21,                   // 何戦目で、敵がひとりでに強くなるのが止まるか
 rows:5,paths:3,            // マップ：1枚のマスの数（ヌシを除く）と、道の本数
 w:{zako:46,event:20,elite:34}, // マスの出やすさ（1マス目は札使い、ヌシの1つ手前は神社か「？」）
 eliteFrom:2,               // 強敵が出はじめるマス
 forceFrom:30,              // 何戦目から、祟りを必ず選ぶか
 jackEvery:30,              // 何戦越えるごとに、次のヌシの札が大当たりに決まるか
 kizami:40,shirushi:100,    // 何戦越えるごとに、力を刻めるか・印を刻めるか
 pastFrom:4,pastGap:8,pastRate:.5, // 過去の自分：何戦勝ってから・何戦あけて・強敵のマスでの割合
 life:{zako:3,elite:4,boss:4},bugs:2, // 敵の、はじめのライフと憑依の回数
 lifeEvery:6,bugEvery:12,bugMax:5,    // 何戦ごとに、敵のライフと憑依が1ふえるか
 rare:2,rareEvery:2.5,      // 敵の山札に入る変わり札の枚数（はじめの枚数と、何戦ごとに1枚ふえるか。10枚まで）
 jack:0.05,jackUp:0.02,jackMax:0.8,   // そのうち大当たりの割合（はじめ・1戦ごとの増え方・上限）
 upFrom:20,upEvery:8,       // 何戦目をこえたら、何戦ごとに、敵の札のパワーが1ふえるか
 dropUp:0.06,dropMax:0.6    // ヌシが落とす変わり札が大当たりになる割合の、マップ1枚ごとの増え方と上限
};
const ENC_YAKO={zako:[...ENC.zako[2],...ENC.zako[3]],elite:ENC.elite.flat(),boss:ENC.boss.flat()};

// 今が何戦目か（次の戦い、または戦っている最中の戦い）
const yakoNo=()=>RUN.yako.n+1;
// ヌシの変わり札が、大当たりになる割合。打ち出の小槌があれば2倍
function jackRate(){
 const y=RUN&&RUN.yako;
 const r=y?Math.min(YK.dropMax,JACK_BOSS+YK.dropUp*y.s):JACK_BOSS;
 return Math.min(.9,r*(charmOn('kozuchi')?2:1));
}
// n 戦をこえた先は、ひとりでに強くなるのを止める（YK.flat）。そこからは、引き受けた祟りの分だけ強くなる
function yakoPower(kind,n){
 n=Math.min(n,YK.flat);
 return {life:YK.life[kind]+Math.floor(n/YK.lifeEvery)+tatariN('life'),bugs:Math.min(YK.bugMax,YK.bugs+Math.floor(n/YK.bugEvery))+tatariN('bug'),
  up:Math.max(0,Math.ceil((n-YK.upFrom)/YK.upEvery))+tatariN('up'),rare:Math.min(10,Math.floor(YK.rare+n/YK.rareEvery)+2*tatariN('rare')),jack:Math.min(.95,Math.min(YK.jackMax,YK.jack+YK.jackUp*n)+.15*tatariN('jack'))};
}
// 敵の山札：弱い札から順に、変わり札に入れかえる
function yakoDeck(deck,pow){
 const l=deck.slice().sort((a,b)=>val(def(a))-val(def(b)));
 for(let i=0;i<pow.rare;i++) l[i]=rollTier(Math.random()<pow.jack?'jack':'boss');
 return l;
}

/* ---------- 記録（このブラウザにだけ残る） ---------- */
const YAKO_KEY='kamurogi-yako';
function yakoBest(){ try{ const n=JSON.parse(localStorage.getItem(YAKO_KEY)||'0'); return Number.isInteger(n)&&n>0?n:0; }catch(e){ return 0; } }
function yakoRecord(n){ if(n>yakoBest()) try{ localStorage.setItem(YAKO_KEY,JSON.stringify(n)); }catch(e){} }

/* ---------- 入り口と終わり ---------- */
// 百鬼踏破の画面から。まず、夜行のお守りを1つ選ぶ
function startYako(){
 if(!RUN||!RUN.cleared||RUN.yako) return;
 const past=pastDecks();
 RUN.yako={s:0,n:0,best:yakoBest(),j:0,sure:false,q:[],t:{},past:past.length?pickOf(past):null,met:-99};
 RUN.cleared=RUN.done=false; RUN.prize=null; RUN.kind=null;
 newFloor();
 RUN.charmOpts=rollCharms(true);
 if(RUN.charmOpts){ charmSel=charmDrop=null; saveRun('charm'); drawCharm(); } else showMap();
}
// quit＝自分で終わりにした list＝呪文の一覧を出す
function showYakoEnd(list,quit){
 G=null; RUN.done=true; keepPast(yakoNo());
 const n=yakoNo(),at=quit?RUN.yako.n:n,rec=n>RUN.yako.best&&at>0;
 const sub=quit?(RUN.yako.n?`${RUN.yako.n}戦を勝ち抜き、夜の道を引き返した`:'夜の道を引き返した'):`${n}戦目で${foeWho().name}に敗れた…`;
 const hd=`<div class="hd"><p class="big-r">無限夜行</p><p class="sub">${sub}</p>${rec&&!quit?`<p class="rec">最高記録！　${n}戦目</p>`:`<p class="sub">最高記録：${yakoBest()}戦目</p>`}`;
 if(!list) return showScreen(`<div class="ttl">${hd}</div><div class="btns"><button class="btn" data-go="end-list">旅をふりかえる</button></div></div>`,'pic los first');
 clearRun();
 showScreen(`<div class="ttl">${hd}${quit?'':`<p class="sub">決着：${endWhy(lastG)}</p>`}<p class="sub">デッキ ${RUN.deck.length}枚で挑戦</p></div>${spellListHTML()}${quit?'':'<button class="btn ghost" data-go="review">負けたときの場と記録を見る</button>'}<div class="btns"><button class="btn" data-go="new">もう一度あそぶ</button><button class="btn ghost" data-go="title">タイトルへ</button></div></div>`,'pic los');
}

// 夜行のごほうび。30戦を越えるごとに、次のヌシの札は必ず大当たり。過去の自分に勝つと、その山札から3枚が出て1枚選べる
function yakoReward(){
 const y=RUN.yako;
 y.sure=RUN.kind==='boss'&&y.n>=(y.j+1)*YK.jackEvery;
 if(y.sure){ y.j++; return [rollTier('jack')]; }
 return RUN.foe==='past'?shuffle([...new Set(y.past.d)]).slice(0,3):makeReward(RUN.kind);
}
