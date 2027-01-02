// 画面の描画（状態 G と UI から HTML を組み立てる）
'use strict';

/* ---------- 札 ---------- */
// 札の絵・共通の枠・文字は js/card.js の cardFace で重ねる。ここでは状態の印（回生を使った印など）を足す
// 'big' の札だけ名前や効果の文字まで出す。それ以外（手札・場・一覧）は小さい表示
// st＝札に直接つける style（手札の扇の位置）
const auraCls=d=>d.aura?` haura au-${d.aura.id}`:''; // 覚醒のオーラ（css/board.css の .haura）
// 変わり札のふちの色（js/rnd.js の rankOf）。c.as＝ふちだけ別の札に合わせる（力を刻む前の見本。決まるまで、色を変えないため）
const rndCls=id=>isRnd(id)?` rnd ${rankOf(id)}`:'';
function cardHTML(c,x,noTap,st){
 const b=C[c.id],inF=ctrlOf(c),v=inF?pw(c):b.p,d=inF?{...b,k:kwOf(c),fx:c.nul||spent(c,b.fx)?undefined:b.fx,off:!c.nul&&!!b.fx&&b.fx.t[0]==='S'&&!fxOf(c)}:spent(c,b.fx)?{...b,fx:undefined}:b;
 const fresh=c.t&&Date.now()-c.t<300?' fresh':'';
 return `<div class="cd ${x||''}${rndCls(c.as||c.id)}${auraCls(d)}${fresh}"${st?` style="${st}"`:''} ${noTap?'':`data-u="${c.u}" role="button" tabindex="0"`} aria-label="${d.n} パワー${v}">${cardFace(c.id,d,v,v>d.p,!/\bbig\b/.test(x||''))}${c.ex?'<u class="exs">復活済</u>':''}</div>`;
}
// くわしく見る札：右下に虫眼鏡。押すと札を画面いっぱいに表示（鑑賞用）
const ZOOM_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>';
function zoomCardHTML(c){
 const d=C[c.id],v=ctrlOf(c)?pw(c):d.p;
 return `<div class="zw">${cardHTML(c,'big',true)}<button class="zm" data-zoom="${c.id}" data-zv="${v}"${c.as?` data-zas="${c.as}"`:''} aria-label="${d.n}を大きく見る">${ZOOM_ICON}</button></div>`;
}
function renderZoom(){
 const z=$('#zoom'),k=UI.zoom?UI.zoom.id+'|'+UI.zoom.v:'';
 if(z.dataset.k===k) return;
 z.dataset.k=k;
 if(!UI.zoom){ z.innerHTML=''; z.classList.remove('on'); return; }
 const {id,v,as}=UI.zoom,d=C[id];
 z.innerHTML=`<div class="cd big zoomed${rndCls(as||id)}${auraCls(d)}" role="img" aria-label="${d.n} パワー${v}">${cardFace(id,d,v,v>d.p,false)}</div><p class="zh">タップで閉じる</p>`;
 z.classList.add('on');
}
function cls(c){
 const d=UI.data||{},a=[],sk=ctrlOf(c);
 if(d.cs&&d.cs.includes(c.u)) a.push('cand');
 if(UI.sel===c.u||UI.info===c.u) a.push('sel');
 if(G.atk===c.u) a.push('atk');
 if(c.out||dash&&dash.u===c.u) a.push('away'); // 体当たりで飛んでいるあいだ（js/fx.js）と、回生で復活するまでのあいだ
 if(c.ex) a.push('ex');
 if(sk&&c.o&&c.o!==sk) a.push('stolen');
 if(G.flash&&G.flash.u===c.u&&Date.now()-G.flash.t<900) a.push('flash');
 return a.join(' ');
}

/* ---------- 発動の文字 ---------- */
// 墨のひと筆の上に、筆文字が1字ずつサッと現れて、煙のように消える（動きと色は css/board.css の .burst）
const INK='M51 25Q200 8 351 15L337 19Q200 15 55 29ZM51 29Q200 15 348 19L334 22Q200 21 55 32ZM36 32Q200 15 352 22L338 26Q200 22 40 36ZM22 35Q200 26 350 25L336 28Q200 31 26 38ZM23 38Q200 21 354 28L340 33Q200 28 27 43ZM29 41Q200 30 338 31L324 35Q200 35 33 45ZM35 44Q200 28 332 34L318 38Q200 34 39 48ZM41 46Q200 38 355 36L341 39Q200 42 45 49ZM34 51Q200 36 345 41L331 44Q200 41 38 54ZM17 54Q200 43 355 44L341 47Q200 47 21 57ZM37 57Q200 41 358 47L344 50Q200 46 41 60ZM25 59Q200 50 371 49L357 51Q200 54 29 61ZM28 63Q200 45 380 53L366 56Q200 49 32 66ZM15 65Q200 56 381 55L367 59Q200 61 19 69ZM14 69Q200 58 377 59L363 62Q200 63 18 72ZM16 73Q200 55 366 63L352 66Q200 60 20 76ZM21 75Q200 60 376 65L362 69Q200 65 25 79ZM25 78Q200 63 365 68L351 71Q200 68 29 81ZM17 80Q200 66 372 70L358 74Q200 71 21 84ZM29 85Q200 67 346 75L332 79Q200 74 33 89ZM21 86Q200 75 355 76L341 80Q200 81 25 90ZM44 90Q200 74 370 80L356 84Q200 81 48 94ZM21 94Q200 86 316 84L302 88Q200 92 25 98ZM26 96Q200 79 310 86L296 90Q200 85 30 100ZM36 99Q200 83 334 89L320 92Q200 87 40 102ZM36 102Q200 92 353 92L339 96Q200 97 40 106ZM359.1 94.2a2.0 2.0 0 1 0 4.0 0a2.0 2.0 0 1 0 -4.0 0ZM4.2 17.7a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0ZM40.7 76.8a3.0 3.0 0 1 0 5.9 0a3.0 3.0 0 1 0 -5.9 0ZM31.9 60.2a1.6 1.6 0 1 0 3.3 0a1.6 1.6 0 1 0 -3.3 0ZM23.1 6.7a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0ZM377.5 30.2a1.6 1.6 0 1 0 3.1 0a1.6 1.6 0 1 0 -3.1 0ZM391.7 93.1a2.7 2.7 0 1 0 5.5 0a2.7 2.7 0 1 0 -5.5 0ZM348.4 90.6a1.6 1.6 0 1 0 3.1 0a1.6 1.6 0 1 0 -3.1 0ZM340.6 46.9a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0ZM340.6 72.2a3.0 3.0 0 1 0 6.0 0a3.0 3.0 0 1 0 -6.0 0ZM389.4 94.7a2.4 2.4 0 1 0 4.7 0a2.4 2.4 0 1 0 -4.7 0ZM356.1 94.9a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0 -4.2 0ZM339.3 85.2a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0 -3.0 0ZM336.2 112.6a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0 -3.0 0ZM346.3 32.4a1.4 1.4 0 1 0 2.9 0a1.4 1.4 0 1 0 -2.9 0ZM360.4 33.0a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0Z';
const BURST_COL={祟り:'#e0308c',回生:'#3fbf78',幻影:'#4aa3e0',修羅:'#f0361f',奇襲:'#8a55e8'};
function burstHTML(b){
 const pic=FXIMG.kw[b.word],cs=[...b.word],col=BURST_COL[b.word]||(b.kind==='bug'?'#9a5cf0':b.kind==='fx'?'#c9973a':'#e3432a');
 const size=Math.min(b.kind==='fx'?46:62,300/cs.length);
 const word=pic?`<img src="img/fx/${pic}" alt="${b.word}">`:cs.map((c,i)=>`<i style="animation-delay:${i*Math.min(70,260/cs.length)}ms">${c}</i>`).join('');
 return `<div class="burst ${b.kind}" style="--k:${col};animation-duration:${b.ms}ms"><svg viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path class="k" d="${INK}"/><path d="${INK}"/></svg><b${pic?' class="pic"':''} style="font-size:${size}px">${word}</b>${b.sub?`<span>${b.sub}</span>`:''}</div>`;
}

/* ---------- 対戦画面 ---------- */
// g＝対戦の状態（⚙ の説明の図では、見本の状態を渡す）
const LIFE_DOTS=6;
function barHTML(sk,g=G){
 const s=g[sk],slots=Math.max(s.max,s.life);
 // ライフが多い相手（無限夜行）は、勾玉1つと数字で出す
 const dots=slots>LIFE_DOTS?`<i></i><b>×${s.life}</b>`:Array.from({length:slots},(_,i)=>`<i class="${i>=s.life?'off':s.warm&&i===s.life-1?'warm':''}"></i>`).join('');
 const bugs=Array.from({length:s.bmax},(_,i)=>`<i class="${i>=s.bugs?'off':s.carry&&i===s.bmax-1?'warm':''}"></i>`).join('');
 const left=sk==='e'?`<span class="who"><span class="seal">${g.eg}</span><b class="aura">${s.name.replace("面の","面の<wbr>")}</b></span>`:`<span class="who"><span class="seal">我</span>あなた</span>`;
 const extra=sk==='e'?`<span class="st cnt"><span>手札${s.hand.length}</span><span>山札${s.deck.length}</span></span><button class="nv pile" data-a="menu" data-t="foe" aria-label="相手の捨て札${tatariSum()&&g===G?'と祟り':''}を見る（${s.disc.length}枚）">${navIcon('pile')}<i>${s.disc.length}</i>${tatariSum()&&g===G?`<u>${SKULL}</u>`:''}</button>`:`<span class="st">山札${s.deck.length}</span><button class="nv bag" data-a="menu" data-t="deck" aria-label="持ち物を見る（デッキ・お守り・記録）">${navIcon('bag')}</button>`;
 return `${left}<span class="st" title="ライフ"><span class="lb">ライフ</span><span class="dots">${dots}</span></span><span class="st" title="憑依の残り回数"><span class="lb">憑依</span><span class="bugs">${bugs}</span></span>${extra}`;
}
function midHTML(){
 const d=UI.data||{};
 let b='';
 if(UI.mode==='hunt') b=d.free?'<button class="btn" data-a="no-hunt">直接攻撃する</button>':'<button class="btn ghost" data-a="no-hunt">指名しない</button>';
 if(UI.mode==='block') b='<button class="btn ghost" data-a="no-block">ブロックしない</button>';
 if(UI.mode==='frenzy') b='<button class="btn" data-a="fz-yes">もう一度攻撃</button><button class="btn ghost" data-a="fz-no">ここでやめる</button>';
 if(UI.mode==='target'&&d.skip) b='<button class="btn ghost" data-a="no-pick">'+(d.skip===true?'選ばない':d.skip)+'</button>';
 if(UI.mode==='steal'&&UI.peek) b='<button class="btn" data-a="unpeek">憑依するか決める</button>';
 if(UI.mode==='review') b=`<button class="btn" data-go="review-end">${G.res==='win'?'報酬にもどる':'結果にもどる'}</button><button class="btn ghost" data-a="menu" data-t="log">記録を見る</button>`;
 let pr=d.prompt||(UI.mode==='act'?'札を1枚出すか、場の札で攻撃しよう':'');
 if(['target','hunt','block'].includes(UI.mode)) pr+='（光っている札をタップ）';
 const pend=G.pend&&!(UI.mode==='steal'&&UI.peek)?`<div class="pend">${cardHTML(G.pend.c,'big',true)}<span class="lbl">${nm(G.pend.by)}が出した札</span></div>`:'';
 const ban=G.res&&UI.mode!=='review'?`<div class="ban">${G.res==='win'?'勝利':'敗北'}</div>`:'';
 return `<div class="msg">${UI.mode==='review'?`決着：${endWhy(G)}`:G.msg||''}</div>${pr?`<div class="prm">${pr}</div>`:''}${b?`<div class="btns">${b}</div>`:''}${pend}${ban}`;
}
function findU(u){
 if(!G) return null;
 for(const c of [...G.p.hand,...G.p.field,...G.e.field]) if(c.u===u) return c;
 return G.pend&&G.pend.c.u===u?G.pend.c:null;
}
// 変わり札のとき：もとの札とくらべられるように、ふだんの姿を添える
function rndNote(id){
 if(!isRnd(id)) return '';
 const b=C[baseId(id)],a=C[id].aura;
 return `${a?'<p class="rk au"><b>覚醒</b>無限夜行で、新しい力に目覚めた札</p>':''}<p class="rk ${rankOf(id)}"><b>${RANK_N[rankOf(id)]}</b>ふだんは パワー${b.p}${b.k.length?'・'+b.k.join('・'):''}${b.fx?'／'+fxText(b.fx):''}</p>`;
}
// plain＝呪文を出さない（まだもらっていない札）
function infoHTML(c,plain){
 const d=C[c.id],v=ctrlOf(c)?pw(c):d.p;
 // held＝この札（スサノオ）が今キーワードを奪っている相手の札
 const tgt=c.seal&&findU(c.seal),held=tgt&&sealer(tgt)===c?tgt:null;
 const kl=kwOf(c).map(k=>`<li><b>${k}</b>${KWD[k]}${d.k.includes(k)?'':held&&C[held.id].k.includes(k)?'（奪った力）':k==='修羅'?'（この札の効果）':'（場のほかの札の力）'}</li>`).join('');
 // スサノオに封じられて、もとのキーワードがなくなっているとき。奪っている側には、どの札から奪っているかを出す
 const seal=held?`<p class="fx">今は「${C[held.id].n}」のキーワードを奪っている</p>`:'';
 const lost=d.k.length&&sealer(c)?`<p class="fx">今は、${C[sealer(c).id].n}にキーワード（${d.k.join('・')}）を奪われている</p>`:'';
 // クシナダが守っている札
 const pro=c.bless&&!c.nul&&findU(c.bless),blessed=pro&&blesser(pro)===c?`<p class="fx">今は「${C[pro.id].n}」に、幻影と回生を与えている</p>`:'';
 // アマテラスなどに、使えなくされているキーワード
 const bans=c.nul||sealer(c)||kwStop(c)?'':d.k.map(k=>[k,banStop(c,k)]).filter(([,o])=>o).map(([k,o])=>`<p class="fx">今は、${C[o.id].n}の力で${k}を使えない</p>`).join('');
 const kst=!c.nul&&!sealer(c)&&d.k.length&&kwStop(c),sst=!c.nul&&d.fx&&d.fx.t[0]==='S'&&!fxOf(c)&&standStop(c);
 const stop=spent(c,d.fx)&&!c.nul?'<p class="fx">復活したときに使ったので、討死の効果はもう出ない</p>':c.nul?'<p class="fx">今は、キーワードと効果を無効にされている</p>':(kst?`<p class="fx">今は、${C[kst.id].n}の力でキーワード（${d.k.join('・')}）を使えない</p>`:'')+(sst?`<p class="fx">今は、${C[sst.id].n}の力で「常時」の効果を使えない</p>`:'');
 return `${rndNote(c.id)}<p class="sp">パワー ${v}${v!==d.p?`（もとは${d.p}）`:''}${c.ex?'・回生は使用ずみ':''}</p>${kl?`<ul class="kl">${kl}</ul>`:''}${lost}${bans}${seal}${blessed}${stop}${d.fx?`<p class="fx">${fxText(d.fx)}</p>${fxNote(d.fx)?`<p class="fxn">${fxNote(d.fx)}</p>`:''}`:(kl||lost||bans?'':'<p class="fx">効果なし</p>')}${!plain&&isRnd(c.id)?`<p class="rk">呪文　<span class="spl">${spellText(spellOf(c.id))}</span></p>`:''}`;
}
// ブロック・奇襲の指名で、選んだ札と攻撃役が戦ったときの結果の予想
function previewHTML(c){
 const att=findU(G.atk);
 if(!att||att===c) return '';
 const r=outcome(att,c);
 const mine=UI.mode==='block';
 const meD=mine?r.bD:r.aD,themD=mine?r.aD:r.bD;
 const txt=themD&&!meD?'相手を破壊できる':themD&&meD?'相打ち（両方とも破壊）':meD?'こちらが破壊される':'どちらも残る';
 const tough=[att,c].filter(x=>has(x,'回生')&&!x.ex).length?'（回生で復活する分も含む）':'';
 // 牛鬼（D_TAKE）は、倒した側の札が残ると、それを奪う
 const taken=[[att,r.aH,r.bD],[c,r.bH,r.aD]].filter(([x,d,o])=>d&&!o&&fxOf(x)&&fxOf(x).t==='D_TAKE').map(([x])=>`。ただし「${C[x.id].n}」の討死で、倒した札は奪われる`).join('');
 // 身代わり（S_GUARD）がいると、破壊されるはずの札が残ることがある
 const guard=[[att,r.aD],[c,r.bD]].map(([x,d])=>d&&guardOf(x,[att,c])).filter(Boolean).map(x=>`。「${C[x.id].n}」が身代わりになれる`).join('');
 return `<p class="pv">予想：パワー${pw(att)} 対 ${pw(c)} → ${txt}${tough}${taken}${guard}</p>`;
}
function sheetHTML(){
 const u=UI.sel||UI.info,c=u&&findU(u);
 if(!c) return '';
 const d=C[c.id],cs=(UI.data&&UI.data.cs)||[];
 let act='',pv='';
 if(UI.sel&&UI.mode==='act'){
  if(G.p.hand.includes(c)) act=G.p.field.length<FIELD_MAX?'<button class="btn" data-a="play">この札を出す</button>':`<button class="btn" disabled>場がいっぱい（最大${FIELD_MAX}枚）</button>`;
  else if(G.p.field.includes(c)) act=atkStop(c)?`<button class="btn" disabled>${C[atkStop(c).id].n}に止められて攻撃できない</button>`:'<button class="btn" data-a="atk">この札で攻撃</button>';
 }
 if(UI.sel&&cs.includes(c.u)){
  const verb=UI.mode==='block'?'この札でブロック':UI.mode==='hunt'?'この札を指名する':(UI.data.verb||'これに決める');
  act=`<button class="btn" data-a="pick">${verb}</button>`;
  if(UI.mode==='block'||UI.mode==='hunt') pv=previewHTML(c);
 }
 return `${zoomCardHTML(c)}<div class="sx"><h3>${d.n}</h3>${infoHTML(c)}${pv}<div class="btns">${act}<button class="btn ghost" data-a="close">閉じる</button></div></div>`;
}

/* ---------- ダイアログ（憑依・確認・メニュー） ---------- */
function stealHTML(){
 const c=UI.data.c,d=C[c.id];
 return `<div class="box"><h2>${G.e.name}が札を出した</h2>${zoomCardHTML(c)}<p class="fx"><b>${d.n}</b>（パワー${d.p}）${d.k.length?' / '+d.k.join('・'):''}</p>${d.fx?`<p class="fx">${fxText(d.fx)}</p>`:''}<p>憑依で奪いますか？（のこり${G.p.bugs}回）</p><div class="btns"><button class="btn" data-a="steal-yes">憑依する</button><button class="btn ghost" data-a="steal-no">見送る</button></div><p class="note">奪うと、召喚の効果もあなたが使えます。奪われた相手はもう1回手番になります。外側の暗いところをタップすると盤面を確認できます。</p></div>`;
}
// 捨て札から1枚選ぶ（イザナギの効果）。sac なら、手札から捨てる札を選ぶ（鵺の代償）
function discHTML(){
 const {ids,prompt,at,sac}=UI.data;
 return `<div class="box tx menu" role="dialog" aria-modal="true"><h2>${sac?'捨てる札を選ぶ':'捨て札から選ぶ'}</h2><p class="note">${prompt}。${sac?'捨てたあと、山札があれば手札は5枚まで引き直します。':'出した札の召喚の効果も発動します。'}</p><div class="mrow">${ids.map((id,i)=>`<button class="mc${at===i?' on':''}" data-dsel="${i}" aria-label="${C[id].n}">${cardHTML(def(id),'',true)}</button>`).join('')}</div><div class="mfoot">${at==null?'':`<div class="mdet">${zoomCardHTML(def(ids[at]))}<div><b>${C[ids[at]].n}</b>${infoHTML(def(ids[at]))}</div></div>`}<div class="btns"><button class="btn" data-a="disc-ok" ${at==null?'disabled':''}>${sac?'この札を捨てる':'この札を場に出す'}</button></div></div></div>`;
}
function confirmHTML(){
 const c=UI.confirm;
 return `<div class="box cf" role="dialog" aria-modal="true"><h2>${c.title}</h2>${c.sub?`<p class="cfs">${c.sub}</p>`:''}<div class="btns"><button class="btn" data-a="cf-ok">${c.ok||'決定'}</button><button class="btn ghost" data-a="cf-no">戻る</button></div></div>`;
}
/* ---------- 右上のアイコン（マップ・持ち物・メニュー） ---------- */
// 旅のあいだは、どの画面でも上に出す（対戦中は、持ち物だけ山札の横に出す）。開いた画面を閉じると、もとの画面にそのまま戻る
// 絵は img/nav/：map＝地図 bag＝巾着袋（持ち物：デッキ・お守り・記録・夜行） menu＝歯車 pile＝重なった札（相手の捨て札）
const navIcon=k=>`<img src="img/nav/${k}.webp" alt="" draggable="false">`;
// 持ち物のタブ。記録は対戦の画面だけ、夜行（祟りと褒美の一覧）は無限夜行だけ
const BAG=['deck','charm','log','yako'];
// 開いている画面が、どのアイコンのものか
const navOf=t=>['map','charm','foe','zukan'].includes(t)?t:BAG.includes(t)?'bag':'menu';
function hereLabel(){
 if(RUN.yako) return `無限夜行・${yakoNo()}戦目`;
 const n=RUN.pos==null?null:RUN.map.nodes[RUN.pos];
 return `${RUN.floor+1}階・${!n?'入口':n.t==='boss'?'ヌシ':`${n.r+1}マス目`}`;
}
function renderNav(){
 const el=$('#nav'),on=!!RUN&&!RUN.done;
 $('#app').classList.toggle('run',on);
 el.classList.toggle('off',!!UI.confirm); // 確認の途中は押せない
 const cur=UI.menu?navOf(UI.menu.tab):'';
 const b=(k,t,lab,num)=>`<button class="nv${cur===k?' on':''}" data-a="menu" data-t="${t}" data-nav="${k}" aria-label="${lab}" aria-expanded="${cur===k}"${UI.confirm?' disabled':''}>${navIcon(k)}${num!=null?`<i>${num}</i>`:''}</button>`;
 // 持っているお守り。タップすると効果が見られる
 const ch=on?myCharms():[];
 const chb=ch.length?`<button class="chn${cur==='charm'?' on':''}" data-a="menu" data-t="charm" data-nav="charm" aria-label="お守りを見る（${ch.map(x=>x.n).join('・')}）" aria-expanded="${cur==='charm'}"${UI.confirm?' disabled':''}>${ch.map(x=>charmIcon(x.id)).join('')}</button>`:'';
 const h=on?`<span class="here" role="img" aria-label="今いるところ：${hereLabel()}"><span class="crw"><img src="img/map/crow.webp" alt="" draggable="false"></span>${RUN.yako?`${yakoNo()}戦目`:`${RUN.floor+1}-${RUN.pos==null?0:RUN.map.nodes[RUN.pos].r+1}`}</span>${chb}${b('map','map','マップを見る')}${G?'':b('bag','deck',`持ち物を見る（デッキ${RUN.deck.length}枚・お守り）`,RUN.deck.length)}${b('menu','rules','メニュー（あそびかた・設定・中断）')}`:'';
 if(el.dataset.h!==h){ el.dataset.h=h; el.innerHTML=h; }
}
const TABS={rules:'あそびかた',kw:'アイコン',set:'設定',deck:'デッキ',charm:'お守り',log:'記録',yako:'夜行'};
const tabBar=(tabs,cur)=>`<div class="tabs" role="tablist">${tabs.map(t=>`<button class="tab${t===cur?' on':''}" role="tab" aria-selected="${t===cur}" data-tab="${t}">${TABS[t]}</button>`).join('')}</div>`;
function menuHTML(){
 const m=UI.menu;
 if(m.tab==='zukan') return zukanHTML();
 // マップは、マップの画面と同じ全面の絵で見せる
 if(RUN&&m.tab==='map') return `<div class="box menu mapv" role="dialog" aria-modal="true" aria-label="マップ（${hereLabel()}）"><div class="mapw">${mapHTML(true)}<div class="mbar">${legendHTML()}<button class="btn" data-a="x">閉じる</button></div></div></div>`;
 // 持ち物：デッキ・お守り・記録
 if(RUN&&BAG.includes(m.tab)){
  const tabs=BAG.filter(t=>(G||t!=='log')&&(RUN.yako||t!=='yako'));
  if(!tabs.includes(m.tab)) m.tab='deck';
  const body={deck:deckTab,charm:charmTab,log:logTab,yako:yakoTab}[m.tab]();
  return `<div class="box tx menu" role="dialog" aria-modal="true">${tabBar(tabs,m.tab)}${body}<div class="mfoot">${pickHTML()}<div class="btns"><button class="btn" data-a="x">閉じる</button></div></div></div>`;
 }
 if(G&&m.tab==='foe') return `<div class="box tx menu" role="dialog" aria-modal="true">${foeTab()}<div class="mfoot">${pickHTML()}<div class="btns"><button class="btn" data-a="x">閉じる</button></div></div></div>`;
 const tabs=RUN?['rules','kw','set']:['rules','kw','set','deck'];
 if(!tabs.includes(m.tab)) m.tab='rules';
 const help=HELP[m.tab],body=help?helpTab(m):{set:setTab,deck:deckTab}[m.tab]();
 // ランの途中（マップ・戦い）は、中断とやめるボタンを出す
 const ops=RUN?`<div class="runops"><button class="btn ghost" data-go="suspend">中断してタイトルへ</button><button class="btn ghost warn" data-go="quit">${RUN.yako?'無限夜行を終える':'このランをやめる'}</button></div>`:'';
 return `<div class="box tx menu${help?' hbox':''}" role="dialog" aria-modal="true">${tabBar(tabs,m.tab)}${body}<div class="mfoot">${m.tab==='deck'?pickHTML():''}${help?pagerHTML(m):'<div class="btns"><button class="btn" data-a="x">閉じる</button></div>'}${ops}</div></div>`;
}
function setTab(){
 return `<h3>相手の行動の速さ</h3><p class="note">相手が札を出す・攻撃するなどの「〇〇が〇〇した」を見せておく長さ。自分の行動の速さは変わりません。</p>
<div class="seg" role="radiogroup" aria-label="相手の行動の速さ">${Object.keys(PACE).map(k=>`<button class="tab${SETTINGS.pace===k?' on':''}" role="radio" aria-checked="${SETTINGS.pace===k}" data-pace="${k}">${PACE[k].n}</button>`).join('')}</div>
<h3>操作と演出</h3><label class="sw"><input type="checkbox" id="opt-confirm" ${SETTINGS.confirm?'checked':''}><span>決定の前に確認を出す</span></label>
<label class="sw"><input type="checkbox" id="opt-nofx" ${SETTINGS.fx?'':'checked'}><span>演出オフ<small>光の粒や札の動きを止めます。スマホが熱くなるときに</small></span></label>`;
}
// 小さい札のアイコン（説明は js/help.js）
const iconKW=k=>`<span class="ico ik">${KW[k]}</span>`,iconFX=t=>`<span class="ico it">${TRG[t]}</span>`;
const byP=(a,b)=>C[a].p-C[b].p;
// pins＝神社で固定した札（ids の何番目か）
function cardRow(ids,pins=[]){
 return ids.length?`<div class="mrow">${ids.map((id,i)=>`<button class="mc${UI.menu.pick===id?' on':''}" data-mi="${id}" aria-label="${C[id].n}${pins.includes(i)?'（固定中）':''}">${cardHTML(def(id),pins.includes(i)?'pin':'',true)}</button>`).join('')}</div>`:'<p class="none">なし</p>';
}
// 選んだ札の説明。一覧のどこをタップしても見えるように、画面の下に出す
function pickHTML(){
 const pk=UI.menu.pick;
 return pk?`<div class="mdet">${zoomCardHTML(def(pk))}<div><b>${C[pk].n}</b>${infoHTML(def(pk))}</div></div>`:'';
}
function deckTab(){
 const tip='<p class="note">札をタップすると、くわしい説明が出ます。</p>';
 if(G){
  const p=G.p,e=G.e;
  const groups=[
   ['手札',p.hand.map(c=>c.id)],
   ['場',p.field.filter(c=>c.o!=='e').map(c=>c.id)],
   ['奪った札',p.field.filter(c=>c.o==='e').map(c=>c.id)],
   ['山札（順番はわからない）',p.deck.slice().sort(byP)],
   ['捨て札',p.disc.slice()],
   ['相手に奪われた札',e.field.concat(e.hand).filter(c=>c.o==='p').map(c=>c.id).concat(p.gone)]
  ];
  return `<p class="note">この戦いで使っている${G.p.size||10}枚が、今どこにあるか。札をタップすると、くわしい説明が出ます。</p>${groups.filter(([t,ids])=>ids.length||['手札','山札（順番はわからない）'].includes(t)).map(([t,ids])=>`<h3>${t}（${ids.length}）</h3>${cardRow(ids)}`).join('')}${G.rest.length?`<h3>この戦いでは使わない札（${G.rest.length}）</h3>${cardRow(G.rest.slice().sort(byP))}`:''}`;
 }
 if(!RUN) return tip+STARTERS.map(s=>`<h3>はじめのデッキ：${s.n}（10枚）</h3>${cardRow(s.deck.slice().sort(byP))}`).join('');
 const at=RUN.deck.map((_,i)=>i).sort((a,b)=>byP(RUN.deck[a],RUN.deck[b])||a-b);
 return `<p class="note">ぜんぶで${RUN.deck.length}枚。札をタップすると、くわしい説明が出ます。</p>${RUN.deck.length>deckSize()?`<p class="note">戦いでは、この中から${deckSize()}枚を使います。「固定」の札は必ず入り、残りはランダムです。</p>`:''}${cardRow(at.map(i=>RUN.deck[i]),at.map((i,k)=>RUN.pins.includes(i)?k:-1))}`;
}
// 相手の捨て札。手札と山札は枚数だけで、中身は見せない
function foeTab(){
 const e=G.e,n=e.disc.length;
 return `${e.tale?`<h2 class="aura">${e.name}</h2><p class="note">${e.tale}</p><p class="zlk"><button class="btn ghost" data-a="menu" data-t="zukan">図鑑で読み返す</button></p>`:''}${tatariSum()?tatariBox():''}<h2>相手の捨て札（${n}）</h2><p class="note">${n?'新しい順。札をタップすると、説明が出ます。':'破壊された札や捨てた札が、ここにたまります。'}<br>残りは、手札${e.hand.length}枚・山札${e.deck.length}枚です。</p>${cardRow(e.disc.slice().reverse())}`;
}
// お守りと、茶屋のぬくもり
function charmTab(){
 const l=myCharms();
 return `<p class="note">お守り ${l.length} / ${charmMax()}${RUN.slot?'（神社で枠を1つ増やした）':''}${RUN.yako?'（無限夜行で枠が1つ増えた）':''}</p>${l.map(x=>`<div class="chd">${charmIcon(x.id)}<div><b>${x.n}</b><p>${x.d}</p></div></div>`).join('')||'<p class="note">お守りは、まだ持っていません。強敵か、1・2階のヌシに勝つと1つ選べます。</p>'}${RUN.warm?'<p class="note">茶屋のぬくもり：ライフが減るまで、ライフ+1</p>':''}${!G&&RUN.carry&&charmOn('hyotan')?'<p class="note">人魂の瓢箪：次の戦いは、憑依が1回多い</p>':''}`;
}
function logTab(){
 // 手番ごとのかたまりに分ける。古いセーブの記録は、ただの文字の並び
 const gs=[];
 for(const x of G.log){
  const l=typeof x==='string'?{t:x,h:/の手番$/.test(x)}:x;
  if(l.h||!gs.length) gs.push({h:l.h?l:{t:'はじまり'},l:l.h?[]:[l]});
  else gs[gs.length-1].l.push(l);
 }
 const who=l=>l.by==='p'||l.by==='e'?` class="${l.by}"`:'';
 return `<p class="note">新しい手番が上です。手番の中は、起きた順に並んでいます。<br><span class="lgk p">あなたの行動</span><span class="lgk e">相手の行動</span></p>${gs.reverse().map(g=>`<section class="lgs${g.h.by?' '+g.h.by:''}"><h3>${g.h.t}</h3>${g.l.length?`<ul class="lg">${g.l.map(l=>`<li${who(l)}>${l.t}</li>`).join('')}</ul>`:''}</section>`).join('')}`;
}
// 戦い以外の画面（デッキ選びなど）で、札をタップしたときの説明
function lookHTML(){
 const id=UI.look,d=C[id];
 return `<div class="box" role="dialog" aria-modal="true">${zoomCardHTML(def(id))}<h2>${d.n}</h2><div class="sx look">${infoHTML(def(id))}</div><div class="btns"><button class="btn" data-a="x">閉じる</button></div></div>`;
}
let lastModal={h:'',k:''};
function renderModal(){
 const m=$('#modal');
 let h='',k='';
 if(UI.confirm){ h=confirmHTML(); k='cf'; }
 else if(UI.menu){ h=menuHTML(); k='menu:'+UI.menu.tab+(UI.menu.pg?':'+UI.menu.pg:'')+(UI.menu.zk||''); }
 else if(G&&UI.mode==='steal'&&!UI.peek){ h=stealHTML(); k='steal'; }
 else if(G&&UI.mode==='disc'){ h=discHTML(); k='disc'; }
 else if(UI.learn){ h=learnHTML(); k='learn'; }
 else if(UI.look){ h=lookHTML(); k='look'; }
 renderNav();
 renderZoom();
 if(h===lastModal.h) return;
 // 同じタブを開いたまま中身だけ変わったときは、スクロール位置を保つ
 const old=m.querySelector('.box'),y=old&&k===lastModal.k?old.scrollTop:0;
 m.innerHTML=h; m.classList.toggle('on',!!h); fitHelp();
 const fresh=k!==lastModal.k;
 lastModal={h,k};
 if(fresh&&k==='menu:map') scrollToHere(m.querySelector('.box'));
 if(y){ const nb=m.querySelector('.box'); if(nb) nb.scrollTop=y; }
}

/* ---------- 手札（扇型） ---------- */
// 札を少しずつ重ねて、扇のように並べる。並べ方の計算は css/board.css の .hand とセット
// 左に見える幅に朱印（パワー）が出るので、枚数が増えても強さはわかる。選んだ札はまっすぐ持ち上げる
// 選んだ札の右どなりが隠れて押せなくならないように、そこだけすき間 --g を空けて、ほかの札をつめる
function fanStyle(i,n,sel){
 const t=i-(n-1)/2,deg=t*Math.min(3,18/Math.max(1,n-1));
 const drop=Math.abs(t)*Math.tan(Math.abs(deg)*Math.PI/360);
 // 左はしからの位置 = 扇の幅×a + すき間×b
 let a=n>1?i/(n-1):0,b=0;
 if(n>2&&sel>=0&&sel<n-1){ const k=(i>sel?i-1:i)/(n-2); a=k; b=(i>sel?1:0)-k; }
 return `--a:${a.toFixed(4)};--b:${b.toFixed(4)};--r:${deg.toFixed(2)}deg;--d:${drop.toFixed(4)}`;
}
let handSel=null;
function renderHand(){
 const el=$('#hand'),h=G.p.hand,n=h.length,at=UI.sel||UI.info,sel=h.findIndex(c=>c.u===at);
 el.style.setProperty('--n',Math.max(1,n-1));
 el.innerHTML=h.map((c,i)=>cardHTML(c,cls(c),false,fanStyle(i,n,sel))).join('')||'<span class="empty">手札なし</span>';
 // 手札の札を選んでいるあいだは、説明を手札の上に出す。扇が見えたままなので、つづけてほかの札とくらべられる
 el.classList.toggle('up',sel>=0);
 $('#sheet').classList.toggle('up',sel>=0);
 const u=sel>=0?at:null;
 if(u&&u!==handSel&&fxOn()) play(el.children[sel],[{transform:'none'},{}],{duration:140,easing:'ease-out'});
 handSel=u;
}

/* ---------- まとめて描画 ---------- */
function render(){
 if(G){
  $('#ebar').innerHTML=barHTML('e');
  $('#pbar').innerHTML=barHTML('p');
  const hit=G.hit&&Date.now()-G.hit.t<450?G.hit.sk:null;
  $('#ebar').classList.toggle('hit',hit==='e');
  $('#pbar').classList.toggle('hit',hit==='p');
  if(G.hit&&!G.hit.shown){ G.hit.shown=true; lifeBreak(G.hit); }
  $('#ef').innerHTML=G.e.field.map(c=>cardHTML(c,cls(c))).join('')||'<span class="empty">相手の場</span>';
  $('#pf').innerHTML=G.p.field.map(c=>cardHTML(c,cls(c))).join('')||`<span class="empty">あなたの場（最大${FIELD_MAX}枚）</span>`;
  // 6枚目からは2段（1段に5枚まで）
  $('#ef').classList.toggle('two',G.e.field.length>5);
  $('#pf').classList.toggle('two',G.p.field.length>5);
  renderHand();
  $('#mid').innerHTML=midHTML();
  const sh=sheetHTML();
  $('#sheet').innerHTML=sh;
  $('#sheet').classList.toggle('on',!!sh);
  const fx=$('#fxl'),bt=String(G.burst?G.burst.t:0);
  if(fx.dataset.t!==bt){
   fx.dataset.t=bt;
   const b=G.burst;
   // 発動の文字は2つの場のあいだ（しめ縄の上）に出して、札の動きをかくさない
   if(b){ const m=$('#mid'); fx.style.height=2*m.offsetTop+m.offsetHeight+'px'; }
   fx.innerHTML=b?burstHTML(b):'';
  }
 }
 syncStage();
 renderModal();
}
