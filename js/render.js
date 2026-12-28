// 画面の描画（状態 G と UI から HTML を組み立てる）
'use strict';

/* ---------- 札 ---------- */
// 札の絵・共通の枠・文字は js/card.js の cardFace で重ねる。ここでは状態の印（消耗など）を足す
// 'big' の札だけ名前や効果の文字まで出す。それ以外（手札・場・一覧）は小さい表示
// st＝札に直接つける style（手札の扇の位置）
function cardHTML(c,x,noTap,st){
 const b=C[c.id],inF=ctrlOf(c),v=inF?pw(c):b.p,d=inF?{...b,k:kwOf(c),fx:c.nul?undefined:b.fx}:b;
 const fresh=c.t&&Date.now()-c.t<300?' fresh':'';
 return `<div class="cd ${x||''}${d.rnd?' rnd':''}${isJack(c.id)?' jack':''}${fresh}"${st?` style="${st}"`:''} ${noTap?'':`data-u="${c.u}" role="button" tabindex="0"`} aria-label="${d.n} パワー${v}">${cardFace(c.id,d,v,v>d.p,!/\bbig\b/.test(x||''))}${c.ex?'<u class="exs">消耗</u>':''}</div>`;
}
// くわしく見る札：右下に虫眼鏡。押すと札を画面いっぱいに表示（鑑賞用）
const ZOOM_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>';
function zoomCardHTML(c){
 const d=C[c.id],v=ctrlOf(c)?pw(c):d.p;
 return `<div class="zw">${cardHTML(c,'big',true)}<button class="zm" data-zoom="${c.id}" data-zv="${v}" aria-label="${d.n}を大きく見る">${ZOOM_ICON}</button></div>`;
}
function renderZoom(){
 const z=$('#zoom'),k=UI.zoom?UI.zoom.id+'|'+UI.zoom.v:'';
 if(z.dataset.k===k) return;
 z.dataset.k=k;
 if(!UI.zoom){ z.innerHTML=''; z.classList.remove('on'); return; }
 const {id,v}=UI.zoom,d=C[id];
 z.innerHTML=`<div class="cd big zoomed${d.rnd?' rnd':''}${isJack(id)?' jack':''}" role="img" aria-label="${d.n} パワー${v}">${cardFace(id,d,v,v>d.p,false)}</div><p class="zh">タップで閉じる</p>`;
 z.classList.add('on');
}
function cls(c){
 const d=UI.data||{},a=[],sk=ctrlOf(c);
 if(d.cs&&d.cs.includes(c.u)) a.push('cand');
 if(UI.sel===c.u||UI.info===c.u) a.push('sel');
 if(G.atk===c.u) a.push('atk');
 if(dash&&dash.u===c.u) a.push('away'); // 体当たりで飛んでいるあいだ（js/fx.js）
 if(c.ex) a.push('ex');
 if(sk&&c.o&&c.o!==sk) a.push('stolen');
 if(G.flash&&G.flash.u===c.u&&Date.now()-G.flash.t<900) a.push('flash');
 return a.join(' ');
}

/* ---------- 対戦画面 ---------- */
function barHTML(sk){
 const s=G[sk],slots=Math.max(s.max,s.life);
 const dots=Array.from({length:slots},(_,i)=>`<i class="${i>=s.life?'off':s.warm&&i===s.life-1?'warm':''}"></i>`).join('');
 const bugs=Array.from({length:s.bmax},(_,i)=>`<i class="${i<s.bugs?'':'off'}"></i>`).join('');
 const left=sk==='e'?`<span class="who"><span class="seal">${G.eg}</span>${s.name}</span>`:`<span class="who"><span class="seal">我</span>あなた</span>`;
 const extra=sk==='e'?`<span class="st">手札${s.hand.length}</span>`:`<span class="st">山札${s.deck.length}</span><button class="nv bag" data-a="menu" data-t="deck" aria-label="持ち物を見る（デッキ・お守り・記録）">${NAV_ICON.bag}</button>`;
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
 if(UI.mode==='review') b='<button class="btn" data-go="review-end">報酬にもどる</button><button class="btn ghost" data-a="menu" data-t="log">記録を見る</button>';
 let pr=d.prompt||(UI.mode==='act'?'札を1枚出すか、場の札で攻撃しよう':'');
 if(['target','hunt','block'].includes(UI.mode)) pr+='（光っている札をタップ）';
 const pend=G.pend&&!(UI.mode==='steal'&&UI.peek)?`<div class="pend">${cardHTML(G.pend.c,'big',true)}<span class="lbl">${nm(G.pend.by)}が出した札</span></div>`:'';
 const ban=G.res&&UI.mode!=='review'?`<div class="ban">${G.res==='win'?'勝利':'敗北'}</div>`:'';
 return `<div class="msg">${UI.mode==='review'?`決着：${winWhy(G)}`:G.msg||''}</div>${pr?`<div class="prm">${pr}</div>`:''}${b?`<div class="btns">${b}</div>`:''}${pend}${ban}`;
}
function findU(u){
 if(!G) return null;
 for(const c of [...G.p.hand,...G.p.field,...G.e.field]) if(c.u===u) return c;
 return G.pend&&G.pend.c.u===u?G.pend.c:null;
}
// 変わり札のとき：もとの札とくらべられるように、ふだんの姿を添える
function rndNote(id){
 if(!isRnd(id)) return '';
 const b=C[baseId(id)];
 return `<p class="rk${isJack(id)?' jk':''}"><b>${isJack(id)?'大当たり':'変わり札'}</b>ふだんは パワー${b.p}${b.k.length?'・'+b.k.join('・'):''}${b.fx?'／'+fxText(b.fx):''}</p>`;
}
// plain＝呪文を出さない（まだもらっていない札）
function infoHTML(c,plain){
 const d=C[c.id],v=ctrlOf(c)?pw(c):d.p;
 // held＝この札（スサノオ）が今キーワードを奪っている相手の札
 const tgt=c.seal&&findU(c.seal),held=tgt&&sealer(tgt)===c?tgt:null;
 const kl=kwOf(c).map(k=>`<li><b>${k}</b>${KWD[k]}${d.k.includes(k)?'':held&&C[held.id].k.includes(k)?'（奪った力）':k==='狂乱'?'（この札の効果）':'（場のほかの札の力）'}</li>`).join('');
 // スサノオに封じられて、もとのキーワードがなくなっているとき。奪っている側には、どの札から奪っているかを出す
 const seal=held?`<p class="fx">今は「${C[held.id].n}」のキーワードを奪っている</p>`:'';
 const lost=d.k.length&&sealer(c)?`<p class="fx">今は、${C[sealer(c).id].n}にキーワード（${d.k.join('・')}）を奪われている</p>`:'';
 const kst=!c.nul&&!sealer(c)&&d.k.length&&kwStop(c),sst=!c.nul&&d.fx&&d.fx.t[0]==='S'&&!fxOf(c)&&standStop(c);
 const stop=c.nul?'<p class="fx">今は、キーワードと効果を無効にされている</p>':(kst?`<p class="fx">今は、${C[kst.id].n}の力でキーワード（${d.k.join('・')}）を使えない</p>`:'')+(sst?`<p class="fx">今は、${C[sst.id].n}の力で「常時」の効果を使えない</p>`:'');
 return `${rndNote(c.id)}<p class="sp">パワー ${v}${v!==d.p?`（もとは${d.p}）`:''}${c.ex?'・消耗中':''}</p>${kl?`<ul class="kl">${kl}</ul>`:''}${lost}${seal}${stop}${d.fx?`<p class="fx">${fxText(d.fx)}</p>`:(kl||lost?'':'<p class="fx">効果なし</p>')}${!plain&&isRnd(c.id)?`<p class="rk">呪文　<span class="spl">${spellText(spellOf(c.id))}</span></p>`:''}`;
}
// ブロック・狩猟の指名で、選んだ札と攻撃役が戦ったときの結果の予想
function previewHTML(c){
 const att=findU(G.atk);
 if(!att||att===c) return '';
 const r=outcome(att,c);
 const mine=UI.mode==='block';
 const meD=mine?r.bD:r.aD,themD=mine?r.aD:r.bD;
 const txt=themD&&!meD?'相手を破壊できる':themD&&meD?'相打ち（両方とも破壊）':meD?'こちらが破壊される':'どちらも残る';
 const tough=[att,c].filter(x=>has(x,'強靭')&&!x.ex).length?'（強靭の耐える分も含む）':'';
 // 牛鬼（D_TAKE）は、倒した側の札が残ると、それを奪う
 const taken=[[att,r.aD,r.bD],[c,r.bD,r.aD]].filter(([x,d,o])=>d&&!o&&fxOf(x)&&fxOf(x).t==='D_TAKE').map(([x])=>`。ただし「${C[x.id].n}」の戦死で、倒した札は奪われる`).join('');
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
 return `<div class="box"><h2>${G.e.name}が札を出した</h2>${zoomCardHTML(c)}<p class="fx"><b>${d.n}</b>（パワー${d.p}）${d.k.length?' / '+d.k.join('・'):''}</p>${d.fx?`<p class="fx">${fxText(d.fx)}</p>`:''}<p>憑依で奪いますか？（のこり${G.p.bugs}回）</p><div class="btns"><button class="btn" data-a="steal-yes">憑依する</button><button class="btn ghost" data-a="steal-no">見送る</button></div><p class="note">奪うと、プレイ効果もあなたが使えます。奪われた相手はもう1回手番になります。外側の暗いところをタップすると盤面を確認できます。</p></div>`;
}
// 捨て札から1枚選ぶ（イザナギの効果）。sac なら、手札から捨てる札を選ぶ（鵺の代償）
function discHTML(){
 const {ids,prompt,at,sac}=UI.data;
 return `<div class="box tx menu" role="dialog" aria-modal="true"><h2>${sac?'捨てる札を選ぶ':'捨て札から選ぶ'}</h2><p class="note">${prompt}。${sac?'捨てたあと、山札があれば手札は5枚まで引き直します。':'出した札のプレイ効果も発動します。'}</p><div class="mrow">${ids.map((id,i)=>`<button class="mc${at===i?' on':''}" data-dsel="${i}" aria-label="${C[id].n}">${cardHTML(def(id),'',true)}</button>`).join('')}</div><div class="mfoot">${at==null?'':`<div class="mdet">${zoomCardHTML(def(ids[at]))}<div><b>${C[ids[at]].n}</b>${infoHTML(def(ids[at]))}</div></div>`}<div class="btns"><button class="btn" data-a="disc-ok" ${at==null?'disabled':''}>${sac?'この札を捨てる':'この札を場に出す'}</button></div></div></div>`;
}
function confirmHTML(){
 const c=UI.confirm;
 return `<div class="box cf" role="dialog" aria-modal="true"><h2>${c.title}</h2>${c.sub?`<p class="cfs">${c.sub}</p>`:''}<div class="btns"><button class="btn" data-a="cf-ok">${c.ok||'決定'}</button><button class="btn ghost" data-a="cf-no">戻る</button></div></div>`;
}
/* ---------- 右上のアイコン（マップ・持ち物・メニュー） ---------- */
// 旅のあいだは、どの画面でも上に出す（対戦中は、持ち物だけ山札の横に出す）。開いた画面を閉じると、もとの画面にそのまま戻る
const NAV_ICON={
 map:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 3.5v14.5M15 6v14.5"/></svg>',
 // 巾着袋＝持ち物（デッキ・お守り・記録）
 bag:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 8.6C5.6 10.6 3.4 13.6 3.4 16.6c0 3.2 2.4 4.9 8.6 4.9s8.6-1.7 8.6-4.9c0-3-2.2-6-5.2-8"/><path d="M8.6 8.6L6.6 4.2c1.3-1 2.5-1 3.6-.1 1.1-1 2.5-1 3.6 0 1.1-.9 2.3-.9 3.6.1l-2 4.4z"/><path d="M7.6 8.6h8.8M15.8 8.6c2.2.2 3.4 1.2 3.8 3.2M15.8 8.6c1.4.9 1.9 2.2 1.5 4"/></svg>',
 menu:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/><circle cx="12" cy="12" r="6.5"/></svg>'
};
// 持ち物のタブ。記録は対戦の画面だけ
const BAG=['deck','charm','log'];
// 開いている画面が、どのアイコンのものか
const navOf=t=>t==='map'||t==='charm'?t:BAG.includes(t)?'bag':'menu';
function hereLabel(){
 const n=RUN.pos==null?null:RUN.map.nodes[RUN.pos];
 return `${RUN.floor+1}階・${!n?'入口':n.t==='boss'?'ボス':`${n.r+1}マス目`}`;
}
function renderNav(){
 const el=$('#nav'),on=!!RUN&&!RUN.done;
 $('#app').classList.toggle('run',on);
 el.classList.toggle('off',!!UI.confirm); // 確認の途中は押せない
 const cur=UI.menu?navOf(UI.menu.tab):'';
 const b=(k,t,lab,num)=>`<button class="nv${cur===k?' on':''}" data-a="menu" data-t="${t}" data-nav="${k}" aria-label="${lab}" aria-expanded="${cur===k}"${UI.confirm?' disabled':''}>${NAV_ICON[k]}${num!=null?`<i>${num}</i>`:''}</button>`;
 // 持っているお守り。タップすると効果が見られる
 const ch=on?myCharms():[];
 const chb=ch.length?`<button class="chn${cur==='charm'?' on':''}" data-a="menu" data-t="charm" data-nav="charm" aria-label="お守りを見る（${ch.map(x=>x.n).join('・')}）" aria-expanded="${cur==='charm'}"${UI.confirm?' disabled':''}>${ch.map(x=>charmIcon(x.id)).join('')}</button>`:'';
 const h=on?`<span class="here" role="img" aria-label="今いるところ：${hereLabel()}"><span class="crw"><img src="img/map/crow.webp" alt="" draggable="false"></span>${RUN.floor+1}-${RUN.pos==null?0:RUN.map.nodes[RUN.pos].r+1}</span>${chb}${b('map','map','マップを見る')}${G?'':b('bag','deck',`持ち物を見る（デッキ${RUN.deck.length}枚・お守り）`,RUN.deck.length)}${b('menu','rules','メニュー（あそびかた・設定・中断）')}`:'';
 if(el.dataset.h!==h){ el.dataset.h=h; el.innerHTML=h; }
}
const TABS={rules:'あそびかた',kw:'アイコン',set:'設定',deck:'デッキ',charm:'お守り',log:'記録'};
const tabBar=(tabs,cur)=>`<div class="tabs" role="tablist">${tabs.map(t=>`<button class="tab${t===cur?' on':''}" role="tab" aria-selected="${t===cur}" data-tab="${t}">${TABS[t]}</button>`).join('')}</div>`;
function menuHTML(){
 const m=UI.menu;
 // マップは、マップの画面と同じ全面の絵で見せる
 if(RUN&&m.tab==='map') return `<div class="box menu mapv" role="dialog" aria-modal="true" aria-label="マップ（${hereLabel()}）"><div class="mapw">${mapHTML(true)}<div class="mbar">${legendHTML()}<button class="btn" data-a="x">閉じる</button></div></div></div>`;
 // 持ち物：デッキ・お守り・記録
 if(RUN&&BAG.includes(m.tab)){
  const tabs=G?BAG:BAG.filter(t=>t!=='log');
  if(!tabs.includes(m.tab)) m.tab='deck';
  const body={deck:deckTab,charm:charmTab,log:logTab}[m.tab]();
  return `<div class="box tx menu" role="dialog" aria-modal="true">${tabBar(tabs,m.tab)}${body}<div class="mfoot">${pickHTML()}<div class="btns"><button class="btn" data-a="x">閉じる</button></div></div></div>`;
 }
 const tabs=RUN?['rules','kw','set']:['rules','kw','set','deck'];
 if(!tabs.includes(m.tab)) m.tab='rules';
 const body={rules:rulesTab,kw:kwTab,set:setTab,deck:deckTab}[m.tab]();
 // ランの途中（マップ・戦い）は、中断とやめるボタンを出す
 const ops=RUN?`<div class="runops"><button class="btn ghost" data-go="suspend">中断してタイトルへ</button><button class="btn ghost warn" data-go="quit">このランをやめる</button></div>`:'';
 return `<div class="box tx menu" role="dialog" aria-modal="true">${tabBar(tabs,m.tab)}${body}<div class="mfoot">${m.tab==='deck'?pickHTML():''}<div class="btns"><button class="btn" data-a="x">閉じる</button></div>${ops}</div></div>`;
}
function rulesTab(){
 return `<h3>目的</h3><p>相手のライフを0にしたら勝ち。</p>
<h3>準備</h3><p>ライフ3、憑依2回、山札10枚。手札は5枚で、減ったらすぐ山札から5枚まで引きます。</p>
<h3>手番にできること（どちらか1つ）</h3><ul><li>手札から札を1枚出す</li><li>場の札1枚で攻撃する</li></ul>
<h3>憑依（ひょうい）</h3><p>相手が札を出した瞬間に、その札を奪って自分の場に出せます。プレイ効果も奪った側が使います。奪われた側は、すぐにもう1回手番になります。</p>
<h3>攻撃とブロック</h3><p>守る側は札1枚でブロックするか選べます。しなければライフ-1。ブロックしたらパワーの低い方が破壊、同じなら両方破壊。</p>
<h3>そのほか</h3><ul><li>自分の手番に何もできないと負け（手札がなく、場の札がどれも攻撃できないときも）</li><li>場に出せるのは最大${FIELD_MAX}枚（6枚目からは2段に並びます）</li><li>「奪」の印は、奪って（奪われて）場にいる札</li></ul>`;
}
function setTab(){
 return `<h3>相手の行動の速さ</h3><p class="note">相手が札を出す・攻撃するなどの「〇〇が〇〇した」を見せておく長さ。自分の行動の速さは変わりません。</p>
<div class="seg" role="radiogroup" aria-label="相手の行動の速さ">${Object.keys(PACE).map(k=>`<button class="tab${SETTINGS.pace===k?' on':''}" role="radio" aria-checked="${SETTINGS.pace===k}" data-pace="${k}">${PACE[k].n}</button>`).join('')}</div>
<h3>操作と演出</h3><label class="sw"><input type="checkbox" id="opt-confirm" ${SETTINGS.confirm?'checked':''}><span>決定の前に確認を出す</span></label>
<label class="sw"><input type="checkbox" id="opt-nofx" ${SETTINGS.fx?'':'checked'}><span>演出オフ<small>光の粒や札の動きを止めます。スマホが熱くなるときに</small></span></label>`;
}
// 小さい札のアイコンの説明（≡メニューやタイトルの「あそびかた」から、いつでも見られる）
const iconKW=k=>`<span class="ico ik">${KW[k]}</span>`,iconFX=t=>`<span class="ico it">${TRG[t]}</span>`;
function kwTab(){
 return `<p class="note">手札や場の小さい札は、イラスト・パワー・アイコンだけを表示します。札をタップすると名前と効果、虫眼鏡で札全体を大きく見られます。</p>
<h3>キーワード（丸いアイコン）</h3><table class="kt">${Object.keys(KW).map(k=>`<tr><td>${iconKW(k)}${k}</td><td>${KWD[k]}</td></tr>`).join('')}</table>
<h3>効果が出るタイミング（四角いアイコン）</h3><table class="kt"><tr><td>${iconFX('P')}プレイ</td><td>場に出たとき</td></tr><tr><td>${iconFX('A')}攻撃</td><td>攻撃したとき（ブロックが決まる前）</td></tr><tr><td>${iconFX('D')}戦死</td><td>破壊されて捨て札に行ったとき</td></tr><tr><td>${iconFX('S')}常時</td><td>場にいるあいだずっと</td></tr></table>`;
}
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
// お守りと、茶屋のぬくもり
function charmTab(){
 const l=myCharms();
 return `${l.map(x=>`<div class="chd">${charmIcon(x.id)}<div><b>${x.n}</b><p>${x.d}</p></div></div>`).join('')||'<p class="note">お守りは、まだ持っていません。エリートか、1・2階のボスに勝つと1つ選べます。</p>'}${RUN.warm?'<p class="note">茶屋のぬくもり：ライフが減るまで、ライフ+1</p>':''}`;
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
 else if(UI.menu){ h=menuHTML(); k='menu:'+UI.menu.tab; }
 else if(G&&UI.mode==='steal'&&!UI.peek){ h=stealHTML(); k='steal'; }
 else if(G&&UI.mode==='disc'){ h=discHTML(); k='disc'; }
 else if(UI.learn){ h=learnHTML(); k='learn'; }
 else if(UI.look){ h=lookHTML(); k='look'; }
 renderNav();
 renderZoom();
 if(h===lastModal.h) return;
 // 同じタブを開いたまま中身だけ変わったときは、スクロール位置を保つ
 const old=m.querySelector('.box'),y=old&&k===lastModal.k?old.scrollTop:0;
 m.innerHTML=h; m.classList.toggle('on',!!h);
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
   fx.innerHTML=b?`<div class="burst ${b.kind}" style="animation-duration:${b.ms}ms"><b>${b.word}</b>${b.sub?`<span>${b.sub}</span>`:''}</div>`:'';
  }
 }
 syncStage();
 renderModal();
}
