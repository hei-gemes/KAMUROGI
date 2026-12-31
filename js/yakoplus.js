// 無限夜行のやり込み要素：祟り（ヌシのあと）、刻み（40戦ごとに札を強くする）、印（100戦ごとに自分だけの印）、過去の自分
//   戦いのあとにやることは RUN.yako.q に並べておき、報酬・呪文・お守りが終わったら順番に見せる（goMap → drawStep）
//   q の中身：{k:'tatari',o:[祟りのid],f:必ず選ぶか} {k:'gift',id:祟りのごほうびの札} {k:'kizami'} {k:'shirushi'}
'use strict';

/* ---------- 祟り ---------- */
// w=重さ（1〜3。重いほど、ごほうびが豪華） max=重ねられる回数。id はセーブに入るので変えない
const TATARI=[
 {id:'life',w:1,max:99,n:'肥えた影',d:'敵のライフが1多い'},
 {id:'first',w:1,max:1,n:'先走る影',d:'戦いは、必ず相手の先攻で始まる'},
 {id:'rare',w:1,max:3,n:'集まる札',d:'敵の山札の変わり札が2枚多い'},
 {id:'bug',w:2,max:3,n:'群がる人魂',d:'敵の憑依が1回多い'},
 {id:'jack',w:2,max:3,n:'荒ぶる札',d:'敵の変わり札が、大当たりになりやすい'},
 {id:'up',w:3,max:99,n:'深まる闇',d:'敵の札は、すべてパワー+1'},
 {id:'mybug',w:3,max:1,n:'細る灯火',d:'自分の憑依が1回少ない'},
 {id:'mylife',w:3,max:1,n:'削れる命',d:'自分のライフが1少ない'}
];
const TATARI_W={1:{n:'軽い祟り',r:'変わり札を1枚',tier:'mid'},2:{n:'重い祟り',r:'強い変わり札を1枚',tier:'boss'},3:{n:'とても重い祟り',r:'大当たりの変わり札を1枚',tier:'jack'}};
const tatariN=id=>(RUN&&RUN.yako&&RUN.yako.t&&RUN.yako.t[id])||0;
// 3つの候補。なるべく、軽い・重い・とても重いを1つずつ
function rollTatari(){
 const l=shuffle(TATARI.filter(x=>tatariN(x.id)<x.max)),o=[];
 for(const w of [1,2,3]){ const x=l.find(x=>x.w===w); if(x) o.push(x); }
 for(const x of l) if(o.length<3&&!o.includes(x)) o.push(x);
 return o.sort((a,b)=>a.w-b.w).map(x=>x.id);
}
// 今かかっている祟りの一覧（お守りの画面に出す）
const tatariList=()=>TATARI.filter(x=>tatariN(x.id)).map(x=>`<div class="tt"><b>${x.n}${tatariN(x.id)>1?` ×${tatariN(x.id)}`:''}</b><p>${x.d}${tatariN(x.id)>1?'（重なっている）':''}</p></div>`).join('');

/* ---------- 戦いのあとにやること ---------- */
// 勝った直後に呼ぶ（n はもう増えている）。ヌシなら祟り、節目なら刻みと印
function queueYako(){
 const y=RUN.yako;
 if(RUN.kind==='boss') y.q.push({k:'tatari',o:rollTatari(),f:y.n+1>=YK.forceFrom});
 if(y.n%YK.kizami===0) y.q.push({k:'kizami'});
 if(y.n%YK.shirushi===0) y.q.push({k:'shirushi'});
}
// 刻み・印の画面で選んでいる途中のもの。at=デッキの何番目か id=変わったあとの札 g・c=印の字と色
let stepSel={};
// マップへ。先にやることが残っていれば、そちらを見せる
function goMap(){
 const y=RUN.yako;
 if(!y||!y.q.length) return showMap();
 stepSel={}; saveRun('yako'); drawStep();
}
function nextStep(){ RUN.yako.q.shift(); goMap(); }
function drawStep(){
 const s=RUN.yako.q[0],y=scr.scrollTop;
 ({tatari:drawTatari,gift:drawGift,kizami:drawKizami,shirushi:drawShirushi})[s.k](s);
 scr.scrollTop=y;
}
function drawTatari(s){
 const rows=s.o.map(id=>{ const x=TATARI.find(x=>x.id===id),w=TATARI_W[x.w],on=stepSel.t===id; return `<button class="rel tat${on?' on':''}" data-step="t:${id}" aria-pressed="${on}"><span class="tw" aria-label="${w.n}">${'祟'.repeat(x.w)}</span><span><b>${x.n}${tatariN(id)?`（${tatariN(id)+1}つ目）`:''}</b><span>${x.d}</span><span class="gf">ごほうび：${w.r}</span></span></button>`; }).join('');
 showScreen(`<div class="wrap"><h2>祟りを選ぶ</h2><p class="lead">${s.f?'夜は深い。もう、祟りなしでは進めない。1つを引き受けよう。':'ヌシの面から、黒い影がのびてきた。引き受ければ、ごほうびがもらえる。'}祟りは、無限夜行が終わるまで続く。</p>${rows}<div class="btns"><button class="btn" data-go="tatari-ok" ${stepSel.t?'':'disabled'}>この祟りを引き受ける</button>${s.f?'':'<button class="btn ghost" data-go="step-skip">選ばずに進む</button>'}</div></div>`,'win');
}
function takeTatari(){
 const y=RUN.yako,s=y.q[0]; if(!s||s.k!=='tatari'||!s.o.includes(stepSel.t)) return;
 const x=TATARI.find(x=>x.id===stepSel.t);
 y.t[x.id]=tatariN(x.id)+1;
 y.q[0]={k:'gift',id:rollTier(TATARI_W[x.w].tier)};
 stepSel={}; saveRun('yako'); drawStep();
 if(isJack(y.q[0].id)) jackpot();
}
function drawGift(s){
 showScreen(`<div class="wrap">${rareHTML(s.id,'祟りと引きかえに、札がひとりでに浮かびあがった。')}<div class="btns"><button class="btn" data-go="gift-ok">この札をもらう</button><button class="btn ghost" data-go="step-skip">もらわない</button></div></div>`,'win');
}

/* ---------- 刻みと印：札を1枚選んで変える ---------- */
// 札の中身を {ch,k,f,p,m} に分ける（通常札も、番号に直す）
function partsOf(id){
 if(isRnd(id)){ const [ch,r]=id.split('~'),[,k,f,p,m]=r.split('.').map(Number); return {ch,k,f,p,m:m||0}; }
 const b=C[id],t=fxText(b.fx);
 return {ch:id,k:kwNo(b.k),f:+Object.keys(RFX).find(n=>fxText(RFX[n].fx)===t),p:b.p,m:0};
}
function buildCard(o){ const id=`${o.ch}~${RND_VER}.${o.k}.${o.f}.${o.p}${o.m?'.'+o.m:''}`; return regCard(id)?id:null; }
// その札につけられる力。そのキャラらしい候補（RND の k・j・f）だけから選べる
//   キーワードは3個まで。効果は1つだけなので、選ぶと今の効果と入れかわる
function kizamiOpts(id){
 const o=partsOf(id),ks=C[id].k,r=RND[o.ch],bad=(f,l)=>(RFX[f].ng||[]).some(k=>l.includes(k));
 const kw=ks.length>=3?[]:[...new Set([...r.k,...r.j].flatMap(kwList))].filter(k=>!ks.includes(k)&&!bad(o.f,[...ks,k])).map(k=>({t:`${k}をつける`,d:KWD[k],id:buildCard({...o,k:o.k|KW_BIT[k]})}));
 const fx=r.f.filter(f=>f!==o.f&&!RFX[f].bad&&!bad(f,ks)&&o.p<=RFX[f].p[1]+BOSS_UP).map(f=>({t:`${o.f?'効果を入れかえる':'効果をつける'}`,d:fxText(RFX[f].fx),id:buildCard({...o,f})}));
 return [...kw,...fx].filter(x=>x.id);
}
const deckPick=()=>`<ul class="dl">${RUN.deck.map((id,i)=>({id,i})).sort((x,y)=>C[y.id].p-C[x.id].p||x.i-y.i).map(({id,i})=>{ const d=C[id]; return `<li>${cardHTML(def(id),RUN.pins.includes(i)?'pin':'',true)}<div class="dt"><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p>${d.fx?`<p>${fxText(d.fx)}</p>`:''}</div><button class="btn pinb ghost" data-step="at:${i}">選ぶ</button></li>`; }).join('')}</ul>`;
const showCard=id=>`<div class="rare plain">${zoomCardHTML(def(id))}<div class="pn"><h3>${C[id].n}</h3></div></div>`;
function drawKizami(){
 const at=stepSel.at;
 if(at==null) return showScreen(`<div class="wrap"><h2>力を刻む</h2><p class="lead">${RUN.yako.n}戦を越えたしるしに、札1枚へ、キーワードか効果を刻める。選べる力は、札ごとにちがう。</p>${deckPick()}<div class="btns"><button class="btn ghost" data-go="step-skip">刻まずに進む</button></div></div>`,'win');
 const now=RUN.deck[at],l=kizamiOpts(now);
 showScreen(`<div class="wrap"><h2>力を刻む</h2>${showCard(stepSel.id||now)}${l.map(x=>`<button class="rel kz${stepSel.id===x.id?' on':''}" data-step="id:${x.id}" aria-pressed="${stepSel.id===x.id}"><span><b>${x.t}</b><span>${x.d}</span></span></button>`).join('')||'<p class="hint">この札には、もう刻める力がない。</p>'}<div class="btns mapbar"><button class="btn" data-go="kizami-ok" ${stepSel.id?'':'disabled'}>この力を刻む</button><button class="btn ghost" data-go="step-back">札を選び直す</button></div></div>`,'win');
}
// デッキの札を入れかえて、新しい呪文を見せる
function swapCard(at,id){
 RUN.deck[at]=id; addFound(id); nextStep(); showSpell(id);
}
function takeKizami(){
 const s=RUN.yako.q[0],{at,id}=stepSel;
 if(!s||s.k!=='kizami'||!RUN.deck[at]||!kizamiOpts(RUN.deck[at]).some(x=>x.id===id)) return;
 swapCard(at,id);
}
function drawShirushi(){
 const at=stepSel.at;
 if(at==null) return showScreen(`<div class="wrap"><h2>印を刻む</h2><p class="lead">${RUN.yako.n}戦を越えた者だけが、札1枚に自分の印を刻める。印は呪文にも宿り、この札が場に出るたび、印の力が姿をあらわす。</p>${deckPick()}<div class="btns"><button class="btn ghost" data-go="step-skip">刻まずに進む</button></div></div>`,'win');
 const g=stepSel.g||0,c=stepSel.c||0,id=buildCard({...partsOf(RUN.deck[at]),m:markNo(g,c)});
 stepSel.id=id;
 showScreen(`<div class="wrap"><h2>印を刻む</h2>${showCard(id)}<p class="mkn" style="--mk:${MARK_COL[c][1]}">${MARKS[g][1]}</p><div class="mkg" role="radiogroup" aria-label="印の字">${MARKS.map((m,i)=>`<button role="radio" aria-checked="${i===g}" aria-label="${m[1]}" data-step="g:${i}" style="--mk:${MARK_COL[c][1]}">${m[0]}</button>`).join('')}</div><div class="mkg col" role="radiogroup" aria-label="印の色">${MARK_COL.map((m,i)=>`<button role="radio" aria-checked="${i===c}" aria-label="${m[0]}" data-step="c:${i}" style="--mk:${m[1]}"></button>`).join('')}</div><div class="btns mapbar"><button class="btn" data-go="shirushi-ok">この印を刻む</button><button class="btn ghost" data-go="mark-try">演出を見る</button><button class="btn ghost" data-go="step-back">札を選び直す</button></div></div>`,'win');
}
function takeShirushi(){
 const s=RUN.yako.q[0]; if(!s||s.k!=='shirushi'||!stepSel.id) return;
 swapCard(stepSel.at,stepSel.id);
}
// 刻む前に、選んだ印の演出を見てみる
function tryMark(){
 const el=scr.querySelector('.rare .cd'); if(!el||!fxOn()) return;
 scr.scrollTop=0; fxo.classList.add('over');
 const ms=markFx(grab(el),C[stepSel.id].mark,120);
 setTimeout(()=>fxo.classList.remove('over'),ms+700);
}
function pickStep(v){
 const i=v.indexOf(':'),k=v.slice(0,i),x=v.slice(i+1);
 stepSel[k]=['t','id'].includes(k)?x:+x;
 if(k==='at') scr.scrollTop=0;
 drawStep();
}

/* ---------- 過去の自分 ---------- */
// 前の旅で3階を越えたときの山札（10枚）を覚えておき、無限夜行の強敵として出す。新しいものから PAST_MAX 個
const PAST_KEY='kamurogi-past',PAST_MAX=5;
FOES.past={name:'過去の自分',g:'己',life:4,bugs:2,desc:'見おぼえのある手つきで、見おぼえのある札をめくっていく。面の下の顔は、たしかめないほうがいい',deck:STARTERS[0].deck};
function pastDecks(){
 try{ const l=JSON.parse(localStorage.getItem(PAST_KEY)||'[]'); return Array.isArray(l)?l.filter(okPast):[]; }catch(e){ return []; }
}
const okPast=x=>!!x&&Array.isArray(x.d)&&x.d.length===10&&x.d.every(regCard)&&okInt(x.n,1e6);
// 旅の終わりに1回だけ覚える。固定した札と、強い札から10枚
function keepPast(n){
 if(!RUN||RUN.kept) return;
 RUN.kept=true;
 const pin=RUN.pins.filter(i=>i<RUN.deck.length),rest=RUN.deck.map((_,i)=>i).filter(i=>!pin.includes(i)).sort((a,b)=>val(def(RUN.deck[b]))-val(def(RUN.deck[a])));
 const d=[...pin,...rest].slice(0,10).map(i=>RUN.deck[i]);
 if(d.length<10) return;
 try{ localStorage.setItem(PAST_KEY,JSON.stringify([{d,n},...pastDecks()].slice(0,PAST_MAX))); }catch(e){}
}
// 強敵のマスで、過去の自分が出るか
function meetPast(){
 const y=RUN.yako;
 if(!y.past||y.n<YK.pastFrom||y.n-y.met<YK.pastGap||Math.random()>=YK.pastRate) return false;
 y.met=y.n;
 return true;
}
