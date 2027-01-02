// 無限夜行のやり込み要素：祟り（ヌシのあと）、刻み（40戦ごとに札を強くする）。刻んだ札は、覚醒のオーラをまとう
//   戦いのあとにやることは RUN.yako.q に並べておき、報酬・呪文・お守りが終わったら順番に見せる（goMap → drawStep）
//   q の中身：{k:'tatari',o:[祟りのid],f:必ず選ぶか} {k:'gift',id:祟りの褒美の札} {k:'pick',o:[10戦目の札3枚]} {k:'kizami'}
//   {k:'reroll'} 20戦目の引き直し {k:'rolled',id:引き直したあとの札,jk:はじめてエピックになったか}
'use strict';

/* ---------- 祟り ---------- */
// w=重さ（1〜3。重いほど、褒美が豪華） max=重ねられる回数。id はセーブに入るので変えない
const TATARI=[
 {id:'life',w:1,max:99,n:'肥えた影',d:'敵のライフが1多い'},
 {id:'first',w:1,max:1,n:'先走る影',d:'戦いは、必ず相手の先攻で始まる'},
 {id:'rare',w:1,max:3,n:'集まる札',d:'敵の山札の変わり札が2枚多い'},
 {id:'bug',w:2,max:3,n:'群がる人魂',d:'敵の憑依が1回多い'},
 {id:'jack',w:2,max:3,n:'荒ぶる札',d:'敵の変わり札が、エピックになりやすい'},
 {id:'up',w:3,max:99,n:'深まる闇',d:'敵の札は、すべてパワー+1'},
 {id:'mybug',w:3,max:1,n:'細る灯火',d:'自分の憑依が1回少ない'},
 {id:'mylife',w:3,max:1,n:'削れる命',d:'自分のライフが1少ない'}
];
const TATARI_W={1:{n:'軽い祟り',r:`${rankTag('')}を1枚`,tier:'mid'},2:{n:'重い祟り',r:`${rankTag('tsuyo')}の変わり札を1枚`,tier:'boss'},3:{n:'とても重い祟り',r:`${rankTag('jack')}の変わり札を1枚`,tier:'jack'}};
const tatariN=id=>(RUN&&RUN.yako&&RUN.yako.t&&RUN.yako.t[id])||0;
// 3つの候補。なるべく、軽い・重い・とても重いを1つずつ
function rollTatari(){
 const l=shuffle(TATARI.filter(x=>tatariN(x.id)<x.max)),o=[];
 for(const w of [1,2,3]){ const x=l.find(x=>x.w===w); if(x) o.push(x); }
 for(const x of l) if(o.length<3&&!o.includes(x)) o.push(x);
 return o.sort((a,b)=>a.w-b.w).map(x=>x.id);
}
// 今かかっている祟りの一覧（js/yakoplus.js の tatariBox）
const tatariList=()=>TATARI.filter(x=>tatariN(x.id)).map(x=>`<div class="tt"><span class="tw">${SKULL.repeat(x.w)}</span><div><b>${x.n}${tatariN(x.id)>1?` ×${tatariN(x.id)}`:''}</b><p>${x.d}${tatariN(x.id)>1?'（重なっている）':''}</p></div></div>`).join('');
const tatariSum=()=>TATARI.reduce((t,x)=>t+tatariN(x.id),0);

/* ---------- 戦いのあとにやること ---------- */
// 勝った直後に呼ぶ（n はもう増えている）。ヌシなら祟り、節目なら褒美
function queueYako(){
 const y=RUN.yako;
 if(RUN.kind==='boss') y.q.push({k:'tatari',o:rollTatari(),f:y.n+1>=YK.forceFrom});
 if(y.n%YK.lap===YK.pickAt){ const o=new Set(); while(o.size<3) o.add(rollTier('boss')); y.q.push({k:'pick',o:[...o]}); }
 if(y.n%YK.lap===YK.rollAt) y.q.push({k:'reroll'});
 if(y.n%YK.kizami===0) y.q.push({k:'kizami'});
}
// 刻みの画面で選んでいる途中のもの。at=デッキの何番目か id=変わったあとの札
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
 ({tatari:drawTatari,gift:drawGift,pick:drawPick,reroll:drawReroll,rolled:drawRolled,kizami:drawKizami})[s.k](s);
 scr.scrollTop=y;
}
// 祟りの重さを、髑髏の数で見せる
const SKULL=`<img class="sk" src="img/fx/${FXIMG.skull}" alt="" draggable="false">`;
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
 gotFx(y.q[0].id);
}
function drawGift(s){
 showScreen(`<div class="wrap">${rareHTML(s.id,'祟りと引きかえに、札がひとりでに浮かびあがった。')}<div class="btns"><button class="btn" data-go="gift-ok">この札をもらう</button><button class="btn ghost" data-go="step-skip">もらわない</button></div></div>`,'win');
}

/* ---------- 刻み：札を1枚選んで変える ---------- */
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
 const o={...partsOf(id),m:1},ks=C[id].k,r=RND[o.ch],bad=(f,l)=>(RFX[f].ng||[]).some(k=>l.includes(k));
 const kw=ks.length>=3?[]:[...new Set([...r.k,...r.j].flatMap(kwList))].filter(k=>!ks.includes(k)&&!bad(o.f,[...ks,k])).map(k=>({t:`${k}をつける`,d:KWD[k],id:buildCard({...o,k:o.k|KW_BIT[k]})}));
 const fx=r.f.filter(f=>f!==o.f&&!RFX[f].bad&&!isWeaker(RFX[o.f].fx,RFX[f].fx)&&!bad(f,ks)&&o.p<=RFX[f].p[1]+BOSS_UP).map(f=>({t:!o.f?'効果をつける':isWeaker(RFX[f].fx,RFX[o.f].fx)?'今の効果を強める':'効果を入れかえる',d:fxText(RFX[f].fx),id:buildCard({...o,f})}));
 return [...kw,...fx].filter(x=>x.id);
}
const deckPick=(ok=()=>true)=>`<ul class="dl">${RUN.deck.map((id,i)=>({id,i})).filter(x=>ok(x.id)).sort((x,y)=>C[y.id].p-C[x.id].p||x.i-y.i).map(({id,i})=>{ const d=C[id]; return `<li>${cardHTML(def(id),RUN.pins.includes(i)?'pin':'',true)}<div class="dt"><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p>${d.fx?`<p>${fxText(d.fx)}</p>`:''}</div><button class="btn pinb ghost" data-step="at:${i}">選ぶ</button></li>`; }).join('')}</ul>`;
const showCard=(id,as)=>`<div class="rare plain">${zoomCardHTML({...def(id),as})}<div class="pn"><h3>${C[id].n}</h3></div></div>`;
function drawKizami(){
 const at=stepSel.at;
 if(at==null) return showScreen(`<div class="wrap"><h2>力を刻む</h2><p class="lead">${RUN.yako.n}戦を越えたしるしに、札1枚へ、キーワードか効果を刻める。刻んだ札は「覚醒」して特別なオーラを纏う。</p>${deckPick()}<div class="btns"><button class="btn ghost" data-go="step-skip">刻まずに進む</button></div></div>`,'win');
 const now=RUN.deck[at],l=kizamiOpts(now);
 showScreen(`<div class="wrap"><h2>力を刻む</h2>${showCard(stepSel.id?buildCard({...partsOf(stepSel.id),m:partsOf(now).m}):now,now)}<p class="nowp">今の力：${[C[now].k.join('・'),C[now].fx?fxText(C[now].fx):''].filter(Boolean).join('／')||'なし'}</p>${l.map(x=>`<button class="rel kz${stepSel.id===x.id?' on':''}" data-step="id:${x.id}" aria-pressed="${stepSel.id===x.id}"><span><b>${x.t}</b><span>${x.d}</span></span></button>`).join('')||'<p class="hint">この札には、もう刻める力がない。</p>'}<div class="btns mapbar"><button class="btn" data-go="kizami-ok" ${stepSel.id?'':'disabled'}>この力を刻む</button><button class="btn ghost" data-go="step-back">札を選び直す</button></div></div>`,'win');
}
// 決まったらすぐセーブしてから、覚醒の演出を見せ、終わったら新しい呪文を見せる（途中で閉じても、札は変わっている）
function takeKizami(){
 const R=RUN,s=R.yako.q[0],{at,id}=stepSel;
 if(!s||s.k!=='kizami'||!R.deck[at]||!kizamiOpts(R.deck[at]).some(x=>x.id===id)) return;
 const was=scr.querySelector('.rare .cd');
 R.deck[at]=id; addFound(id); R.yako.q.shift(); saveRun('yako');
 const next=()=>{ if(RUN===R&&!R.done){ goMap(); showSpell(id); } };
 if(!was||!fxOn()) return next();
 scr.scrollTop=0;
 const t=document.createElement('div'); t.innerHTML=cardHTML(def(id),'big',true);
 const lay=[fxo,sparkCv],g=grab(was); lay.forEach(e=>e.classList.add('over')); scr.inert=true;
 const ms=awakenFx(g,t.firstElementChild);
 setTimeout(()=>{ scr.inert=false; lay.forEach(e=>e.classList.remove('over')); next(); },ms-120);
}

/* ---------- 10戦目の褒美 ---------- */
function drawPick(s){
 showScreen(`<div class="wrap"><h2>札をひとつ選ぶ</h2><p class="lead">${RUN.yako.n}戦を越えたしるしに、強い力を宿した変わり札が3枚あらわれた。1枚をデッキに加えられる。</p><div class="picks">${s.o.map(id=>{ const d=C[id],on=stepSel.id===id; return `<button class="pick${on?' on':''}" data-step="id:${id}" aria-pressed="${on}">${cardHTML(def(id),'big',true)}<small>${d.k.length?d.k.join('・')+'<br>':''}${d.fx?fxText(d.fx):(d.k.length?'':'効果なし')}</small></button>`; }).join('')}</div><div class="btns"><button class="btn" data-go="pick-ok" ${stepSel.id?'':'disabled'}>この札を加える</button><button class="btn ghost" data-go="step-skip">加えない</button></div></div>`,'win');
}

/* ---------- 20戦目の褒美：変わり札の、キーワードか効果を引き直す ---------- */
// 引き直すと出るかもしれない札。w＝'k' キーワード / 'f' 効果
//   そのキャラらしい候補だけから、今と同じもの・なくなるだけのもの・欠点つきの効果は外す。パワーとオーラは変わらない
function rerollOpts(id,w){
 const o=partsOf(id),ks=C[id].k,r=RND[o.ch],ok=(f,l)=>!(RFX[f].ng||[]).some(k=>l.includes(k));
 const l=w==='k'?[...new Set([...r.k,...r.j])].map(kwList).filter(l=>l.length&&kwNo(l)!==o.k&&ok(o.f,l)).map(l=>({j:l.length>2,id:buildCard({...o,k:kwNo(l)})}))
  :r.f.filter(f=>f!==o.f&&!RFX[f].bad&&ok(f,ks)&&o.p<=RFX[f].p[1]+BOSS_UP).map(f=>({j:ks.length>2,id:buildCard({...o,f})}));
 return l.filter(x=>x.id);
}
// キーワードの引き直しは、ヌシの札と同じ割合（jackRate）でエピックになる
function rollAgain(id,w){
 const l=rerollOpts(id,w); if(w==='f') return pickOf(l).id;
 const j=l.filter(x=>x.j),n=l.filter(x=>!x.j);
 return pickOf(!n.length||j.length&&Math.random()<jackRate()?j:n).id;
}
function drawReroll(){
 const {at,w}=stepSel,no='<button class="btn ghost" data-go="step-skip">引き直さずに進む</button>';
 if(at==null){
  const has=RUN.deck.some(isRnd);
  return showScreen(`<div class="wrap"><h2>力を引き直す</h2><p class="lead">${RUN.yako.n}戦を越えたしるしに、変わり札1枚の、キーワードか効果を引き直せる。何が出るかは、引いてみるまでわからない。</p>${has?deckPick(isRnd):'<p class="hint">変わり札を持っていないので、引き直せない。</p>'}<div class="btns">${no}</div></div>`,'win');
 }
 const now=RUN.deck[at],d=C[now],l=w?rerollOpts(now,w):[];
 const way=(k,t,cur)=>{ const ok=rerollOpts(now,k).length>0; return `<button class="rel kz${w===k?' on':''}" data-step="w:${k}" aria-pressed="${w===k}"${ok?'':' disabled'}><span><b>${t}</b><span>${ok?`今：${cur||'なし'}`:'ほかに出るものがない'}</span></span></button>`; };
 showScreen(`<div class="wrap rr"><h2>力を引き直す</h2>${showCard(now)}${way('k','キーワードを引き直す',d.k.join('・'))}${way('f','効果を引き直す',d.fx?fxText(d.fx):'')}${w?`<div class="may">${w==='k'&&l.some(x=>x.j)&&!isJack(now)?`<p>キーワードが3つそろえば、${RANK_N.jack}！</p>`:''}${isJack(now)&&w==='k'&&l.some(x=>!x.j)?`<p>${RANK_N.jack}ではなくなることもある。</p>`:''}<p>何が出るかは、引いてからのお楽しみ。もとには戻せない。</p></div>`:''}<div class="btns mapbar"><button class="btn" data-go="reroll-ok" ${w&&l.length?'':'disabled'}>引き直す</button><button class="btn ghost" data-go="step-back">札を選び直す</button></div></div>`,'win');
}
// 決まったらすぐセーブする（閉じて開き直しても、結果は変わらない）。そのあと、札をうら返してから結果をめくる
function takeReroll(){
 const R=RUN,y=R.yako,s=y.q[0],{at,w}=stepSel,now=R.deck[at];
 if(!s||s.k!=='reroll'||!isRnd(now)||!w||!rerollOpts(now,w).length) return;
 const id=rollAgain(now,w),z=scr.querySelector('.rare .zw'),cd=z&&z.querySelector('.cd'),jk=isJack(id)&&!isJack(now),up=jk||rankOf(id)==='tsuyo'&&!rankOf(now); // up＝段階が上がったときだけ、演出を出す
 R.deck[at]=id; addFound(id); y.q[0]={k:'rolled',id,jk}; stepSel={}; saveRun('yako');
 const show=()=>{ scr.scrollTop=0; flipWith(drawStep); if(up) gotFx(id,fxOn()?550:0); };
 if(!cd||!fxOn()) return show();
 scr.scrollTop=0; scr.inert=true;
 const P='perspective(800px) ',back=document.createElement('button'); back.className='cd big rnd back'; back.textContent='？';
 cd.animate([{transform:P+'rotateY(0)'},{transform:P+'rotateY(90deg)'}],{duration:220,easing:'ease-in',fill:'forwards'});
 setTimeout(()=>{ cd.replaceWith(back); back.animate([{transform:P+'rotateY(-90deg)'},{transform:P+'rotateY(0)'}],{duration:220,easing:'ease-out'}); },220);
 setTimeout(()=>{ scr.inert=false; if(RUN===R&&!R.done) show(); },900);
}
function drawRolled(s){
 showScreen(`<div class="wrap">${rareHTML(s.id,s.jk?'引き直した力が、エピックに化けた！':'札に、新しい力が宿った。').replace(/<h2>[^！<]*<\/h2>/,'<h2>引き直した札</h2>')}<div class="btns"><button class="btn" data-go="rolled-ok">先へ進む</button></div></div>`,'win');
}

/* ---------- 褒美の一覧（あそびかたと、持ち物の「夜行」） ---------- */
// 次にもらえるのは何戦目か。first＝はじめの回 step＝何戦ごとか
const nextAt=(first,step)=>{ const n=RUN.yako.n; return n<first?first:first+(Math.floor((n-first)/step)+1)*step; };
const YAKO_PIC={rare:'amaterasu~1.2.31.8',p:['kushinada~1.24.24.4','amaterasu~1.16.31.8','orochi~1.20.37.8'],was:'orochi~1.17.37.8',jack:'orochi~1.21.37.8',aura:'kushinada~1.24.65.4.1'};
function yakoPrizes(){
 [YAKO_PIC.rare,...YAKO_PIC.p,YAKO_PIC.was,YAKO_PIC.jack,YAKO_PIC.aura].forEach(regCard);
 const mini=(id,cl='')=>cardHTML(def(id),cl,true),on=!!(RUN&&RUN.yako);
 const box=(pic,at,t,d,first,step)=>{ const nx=on&&first?nextAt(first,step):0; return `<section class="pz"><div class="pzp" aria-hidden="true">${pic}</div><div><p class="pza">${at}${nx?`<em>${nx===RUN.yako.n+1?'次の戦い！':`あと${nx-RUN.yako.n}戦`}</em>`:''}</p><b>${t}</b><p>${d}</p></div></section>`; };
 return [
  box(mini(YAKO_PIC.rare),'ヌシに勝つたび',`${rankTag('tsuyo')}の変わり札を1枚`,`奥へ進むほど、${rankTag('jack')}が出やすくなる${on?`（今は${Math.round(jackRate()*100)}%）`:''}`),
  box(`<span class="tw">${SKULL.repeat(3)}</span>`,'祟りを引き受けたら','重さに応じた変わり札',`髑髏1つ：${rankTag('')}<br>髑髏2つ：${rankTag('tsuyo')}<br>髑髏3つ：${rankTag('jack')}`),
  box(`<span class="fan3">${YAKO_PIC.p.map(x=>mini(x)).join('')}</span>`,`${YK.pickAt}戦を越えたら`,'3枚から1枚選ぶ',`どれも${rankTag('tsuyo')}。そのあとも${YK.lap}戦ごとに`,YK.pickAt,YK.lap),
  box(`${mini(YAKO_PIC.was)}${arw()}${mini(YAKO_PIC.jack)}`,`${YK.rollAt}戦を越えたら`,'変わり札の力を引き直す',`キーワードか効果を選んで引き直す。${rankTag('jack')}に化けることも。そのあとも${YK.lap}戦ごとに`,YK.rollAt,YK.lap),
  box(mini(YAKO_PIC.jack),`${YK.jackEvery}戦を越えたら`,`次のヌシの札が、必ず${rankTag('jack')}`,`そのあとも${YK.jackEvery}戦ごとに`,YK.jackEvery,YK.jackEvery),
  box(mini(YAKO_PIC.aura),`${YK.kizami}戦を越えたら`,'札が覚醒する',`好きなキーワードか効果を付与する。その札は特別なオーラを纏い、場に出ると特殊演出が発生する。そのあとも${YK.kizami}戦ごとに`,YK.kizami,YK.kizami)
 ].join('')+`<h3>無限夜行だけのお守り</h3><p class="note">入り口とヌシのあと、強敵のあとに出ます。</p>${CHARMS.filter(x=>x.yako).map(x=>`<div class="chd">${charmIcon(x.id)}<div><b>${x.n}</b><p>${x.d}</p></div></div>`).join('')}`;
}
// かかっている祟り（持ち物の「夜行」と、相手の捨て札の画面）
const tatariBox=()=>RUN&&RUN.yako?`<h3>かかっている祟り</h3>${tatariList()||'<p class="none">なし</p>'}`:'';
// 持ち物の「夜行」
const yakoTab=()=>`${tatariBox()}<h3>無限夜行の褒美</h3><p class="note">今は${yakoNo()}戦目。最高記録は${Math.max(yakoBest(),RUN.yako.best)}戦目。</p>${yakoPrizes()}`;

function pickStep(v){
 const i=v.indexOf(':'),k=v.slice(0,i),x=v.slice(i+1);
 stepSel[k]=['t','id','w'].includes(k)?x:+x;
 if(k==='at') scr.scrollTop=0;
 drawStep();
}
