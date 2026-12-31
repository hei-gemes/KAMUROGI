// 無限夜行のやり込み要素：祟り（ヌシのあと）、刻み（40戦ごとに札を強くする）、百戦のオーラ（100戦ごとに、札1枚にまとわせる）
//   戦いのあとにやることは RUN.yako.q に並べておき、報酬・呪文・お守りが終わったら順番に見せる（goMap → drawStep）
//   q の中身：{k:'tatari',o:[祟りのid],f:必ず選ぶか} {k:'gift',id:祟りの褒美の札} {k:'kizami'} {k:'aura'}
'use strict';

/* ---------- 祟り ---------- */
// w=重さ（1〜3。重いほど、褒美が豪華） max=重ねられる回数。id はセーブに入るので変えない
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
// 勝った直後に呼ぶ（n はもう増えている）。ヌシなら祟り、節目なら刻みとオーラ
function queueYako(){
 const y=RUN.yako;
 if(RUN.kind==='boss') y.q.push({k:'tatari',o:rollTatari(),f:y.n+1>=YK.forceFrom});
 if(y.n%YK.kizami===0) y.q.push({k:'kizami'});
 if(y.n%YK.aura===0) y.q.push({k:'aura'});
}
// 刻み・オーラの画面で選んでいる途中のもの。at=デッキの何番目か id=変わったあとの札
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
 ({tatari:drawTatari,gift:drawGift,kizami:drawKizami,aura:drawAura})[s.k](s);
 scr.scrollTop=y;
}
// 祟りの重さを、髑髏の数で見せる（絵が届くまでの仮の形）
const SKULL='<svg class="sk" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C8.6 3 4 8 4 14.4c0 3.9 1.7 6.6 4.4 8.3V27c0 1 .8 1.8 1.8 1.8h11.6c1 0 1.8-.8 1.8-1.8v-4.3c2.700-1.700 4.400-4.400 4.400-8.300C28 8 23.400 3 16 3z"/><g fill="#1a1020"><ellipse cx="11" cy="15" rx="3.500" ry="3.900"/><ellipse cx="21" cy="15" rx="3.500" ry="3.900"/><path d="M16 18.500l-1.800 3.400h3.600zM12.400 24.500h1.300v4.300h-1.300zM15.350 24.500h1.300v4.300h-1.300zM18.300 24.500h1.300v4.300h-1.300z"/></g></svg>';
function drawTatari(s){
 const rows=s.o.map(id=>{ const x=TATARI.find(x=>x.id===id),w=TATARI_W[x.w],on=stepSel.t===id; return `<button class="rel tat${on?' on':''}" data-step="t:${id}" aria-pressed="${on}"><span class="tw" aria-label="${w.n}">${SKULL.repeat(x.w)}</span><span><b>${x.n}${tatariN(id)?`（${tatariN(id)+1}つ目）`:''}</b><span>${x.d}</span><span class="gf">褒美：${w.r}</span></span></button>`; }).join('');
 showScreen(`<div class="wrap"><h2>祟りを選ぶ</h2><p class="lead">${s.f?'夜は深い。もう、祟りなしでは進めない。1つを引き受けよう。':'ヌシの面から、黒い影がのびてきた。引き受ければ、褒美がもらえる。'}祟りは、無限夜行が終わるまで続く。</p>${rows}<div class="btns"><button class="btn" data-go="tatari-ok" ${stepSel.t?'':'disabled'}>この祟りを引き受ける</button>${s.f?'':'<button class="btn ghost" data-go="step-skip">選ばずに進む</button>'}</div></div>`,'win');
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

/* ---------- 刻みとオーラ：札を1枚選んで変える ---------- */
// 札の中身を {ch,k,f,p,m} に分ける（通常札も、番号に直す）
function partsOf(id){
 if(isRnd(id)){ const [ch,r]=id.split('~'),[,k,f,p,m]=r.split('.').map(Number); return {ch,k,f,p,m:m||0}; }
 const b=C[id],t=fxText(b.fx);
 return {ch:id,k:kwNo(b.k),f:+Object.keys(RFX).find(n=>fxText(RFX[n].fx)===t),p:b.p,m:0};
}
function buildCard(o){ const id=`${o.ch}~${RND_VER}.${o.k}.${o.f}.${o.p}${o.m?'.'+o.m:''}`; return regCard(id)?id:null; }
// その札につけられる力。そのキャラらしい候補（RND の k・j・f）だけから選べる
//   キーワードは3個まで。効果は1つだけなので、選ぶと今の効果と入れかわる
//   今の効果と同じ中身や、それより弱いだけのもの（isWeaker）は出さない。同じ効果の強いもの・代償なしのものは「強める」と書く
const fxCore=f=>JSON.stringify({...f,n:0,sac:0,ban:0});
const sameFx=(a,b)=>!!a&&!!b&&a.t!=='S_BAN'&&b.t!=='S_BAN'&&fxCore(a)===fxCore(b);
function isWeaker(now,f){
 if(!now) return false;
 if(f.t==='S_BAN') return now.ban===f.ban;
 if(!sameFx(now,f)) return false;
 const up=f.t==='P_KILL_GE'||f.t==='P_SWEEP_GE'?-1:1; // 「パワー〇以上」は、数が小さいほど強い
 return (f.n||0)*up<=(now.n||0)*up&&(f.sac||0)>=(now.sac||0);
}
function kizamiOpts(id){
 const o=partsOf(id),ks=C[id].k,r=RND[o.ch],bad=(f,l)=>(RFX[f].ng||[]).some(k=>l.includes(k));
 const kw=ks.length>=3?[]:[...new Set([...r.k,...r.j].flatMap(kwList))].filter(k=>!ks.includes(k)&&!bad(o.f,[...ks,k])).map(k=>({t:`${k}をつける`,d:KWD[k],id:buildCard({...o,k:o.k|KW_BIT[k]})}));
 const fx=r.f.filter(f=>f!==o.f&&!RFX[f].bad&&!isWeaker(RFX[o.f].fx,RFX[f].fx)&&!bad(f,ks)&&o.p<=RFX[f].p[1]+BOSS_UP).map(f=>({t:!o.f?'効果をつける':isWeaker(RFX[f].fx,RFX[o.f].fx)?'今の効果を強める':'効果を入れかえる',d:fxText(RFX[f].fx),id:buildCard({...o,f})}));
 return [...kw,...fx].filter(x=>x.id);
}
const deckPick=()=>`<ul class="dl">${RUN.deck.map((id,i)=>({id,i})).sort((x,y)=>C[y.id].p-C[x.id].p||x.i-y.i).map(({id,i})=>{ const d=C[id]; return `<li>${cardHTML(def(id),RUN.pins.includes(i)?'pin':'',true)}<div class="dt"><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p>${d.fx?`<p>${fxText(d.fx)}</p>`:''}</div><button class="btn pinb ghost" data-step="at:${i}">選ぶ</button></li>`; }).join('')}</ul>`;
const showCard=id=>`<div class="rare plain">${zoomCardHTML(def(id))}<div class="pn"><h3>${C[id].n}</h3></div></div>`;
function drawKizami(){
 const at=stepSel.at;
 if(at==null) return showScreen(`<div class="wrap"><h2>力を刻む</h2><p class="lead">${RUN.yako.n}戦を越えたしるしに、札1枚へ、キーワードか効果を刻める。選べる力は、札ごとにちがう。</p>${deckPick()}<div class="btns"><button class="btn ghost" data-go="step-skip">刻まずに進む</button></div></div>`,'win');
 const now=RUN.deck[at],l=kizamiOpts(now);
 showScreen(`<div class="wrap"><h2>力を刻む</h2>${showCard(stepSel.id||now)}<p class="nowp">今の力：${[C[now].k.join('・'),C[now].fx?fxText(C[now].fx):''].filter(Boolean).join('／')||'なし'}</p>${l.map(x=>`<button class="rel kz${stepSel.id===x.id?' on':''}" data-step="id:${x.id}" aria-pressed="${stepSel.id===x.id}"><span><b>${x.t}</b><span>${x.d}</span></span></button>`).join('')||'<p class="hint">この札には、もう刻める力がない。</p>'}<div class="btns mapbar"><button class="btn" data-go="kizami-ok" ${stepSel.id?'':'disabled'}>この力を刻む</button><button class="btn ghost" data-go="step-back">札を選び直す</button></div></div>`,'win');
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
function drawAura(){
 const at=stepSel.at;
 if(at==null) return showScreen(`<div class="wrap"><h2>百戦のオーラ</h2><p class="lead">${RUN.yako.n}戦を越えた者だけが、札1枚に特別なオーラをまとわせられる。オーラは呪文にも宿り、この札が場に出るたび、特別な演出が流れる。</p>${deckPick()}<div class="btns"><button class="btn ghost" data-go="step-skip">まとわせずに進む</button></div></div>`,'win');
 stepSel.id=buildCard({...partsOf(RUN.deck[at]),m:1});
 showScreen(`<div class="wrap"><h2>百戦のオーラ</h2>${showCard(stepSel.id)}<div class="btns mapbar"><button class="btn" data-go="aura-ok">この札にまとわせる</button><button class="btn ghost" data-go="aura-try">演出を見る</button><button class="btn ghost" data-go="step-back">札を選び直す</button></div></div>`,'win');
}
function takeAura(){
 const s=RUN.yako.q[0]; if(!s||s.k!=='aura'||!stepSel.id) return;
 swapCard(stepSel.at,stepSel.id);
}
// 決める前に、場に出たときの演出を見てみる
function tryAura(){
 const el=scr.querySelector('.rare .cd'); if(!el||!fxOn()) return;
 scr.scrollTop=0; fxo.classList.add('over');
 const ms=auraFx(grab(el),C[stepSel.id].aura,120);
 setTimeout(()=>fxo.classList.remove('over'),ms+700);
}
function pickStep(v){
 const i=v.indexOf(':'),k=v.slice(0,i),x=v.slice(i+1);
 stepSel[k]=['t','id'].includes(k)?x:+x;
 if(k==='at') scr.scrollTop=0;
 drawStep();
}
