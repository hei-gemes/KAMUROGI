// 画面の描画（状態 G と UI から HTML を組み立てる）
'use strict';

/* ---------- 画面の描画 ---------- */
function cardHTML(c,x,noTap){
 const d=C[c.id],inF=ctrlOf(c),v=inF?pw(c):d.p,f=d.fx;
 const fresh=c.t&&Date.now()-c.t<380?' fresh':'';
 return `<div class="cd ${x||''}${fresh}" ${noTap?'':`data-u="${c.u}" role="button" tabindex="0"`} aria-label="${d.n} パワー${v}"><b class="pw${v>d.p?' up':''}">${v}</b>${f?`<s class="tg">${TRG[f.t[0]]}</s>`:''}<i class="em">${d.g}</i><span class="kw">${d.k.map(k=>`<em>${KW[k]}</em>`).join('')}</span><span class="nm">${d.n}</span>${c.ex?'<u class="exs">消耗</u>':''}</div>`;
}
function cls(c){
 const d=UI.data||{},a=[];
 if(d.cs&&d.cs.includes(c.u)) a.push('cand');
 if(UI.sel===c.u) a.push('sel');
 if(G.atk===c.u) a.push('atk');
 if(c.ex) a.push('ex');
 return a.join(' ');
}
function barHTML(sk){
 const s=G[sk],slots=Math.max(s.max,s.life);
 const dots=Array.from({length:slots},(_,i)=>`<i class="${i<s.life?'':'off'}"></i>`).join('');
 const bugs=Array.from({length:s.bmax},(_,i)=>`<i class="${i<s.bugs?'':'off'}"></i>`).join('');
 const left=sk==='e'?`<span class="who"><span class="seal">${G.eg}</span>${s.name}</span>`:`<span class="who"><span class="seal">我</span>あなた</span>`;
 const extra=sk==='e'?`<span class="st">手札${s.hand.length}</span><button class="ic" data-a="help" aria-label="あそびかた">？</button>`:`<span class="st">山札${s.deck.length}</span><button class="ic" data-a="log">記録</button>`;
 return `${left}<span class="st">ライフ<span class="dots">${dots}</span></span><span class="st" title="憑依の残り回数">憑依<span class="bugs">${bugs}</span></span>${extra}`;
}
function midHTML(){
 const d=UI.data||{};
 let b='';
 if(UI.mode==='hunt') b='<button class="btn ghost" data-a="none">指名しない</button>';
 if(UI.mode==='block') b='<button class="btn ghost" data-a="none">ブロックしない</button>';
 if(UI.mode==='frenzy') b='<button class="btn" data-a="yes">もう一度攻撃</button><button class="btn ghost" data-a="no">ここでやめる</button>';
 const pr=d.prompt||(UI.mode==='act'?'札を1枚出すか、場の妖怪で攻撃しよう':'');
 const pend=G.pend?`<div class="pend">${cardHTML(G.pend.c,'big',true)}<span class="lbl">${nm(G.pend.by)}が出した札</span></div>`:'';
 const ban=G.res?`<div class="ban">${G.res==='win'?'勝利':'敗北'}</div>`:'';
 return `<div class="msg">${G.msg||''}</div>${pr?`<div class="prm">${pr}</div>`:''}${b?`<div class="btns">${b}</div>`:''}${pend}${ban}`;
}
function findU(u){ if(!G) return null; for(const c of [...G.p.hand,...G.p.field,...G.e.field]) if(c.u===u) return c; return null; }
function infoHTML(c,big){
 const d=C[c.id],v=ctrlOf(c)?pw(c):d.p;
 const kl=d.k.map(k=>`<li><b>${k}</b>${KWD[k]}</li>`).join('');
 return `<p class="sp">パワー ${v}${v!==d.p?`（もとは${d.p}）`:''}${c.ex?'・消耗中':''}</p>${kl?`<ul class="kl">${kl}</ul>`:''}${d.fx?`<p class="fx">${fxText(d.fx)}</p>`:(kl?'':'<p class="fx">効果なし</p>')}`;
}
function sheetHTML(){
 const u=UI.sel||UI.info,c=u&&findU(u);
 if(!c) return '';
 const d=C[c.id];
 let act='';
 if(UI.mode==='act'&&UI.sel){
  if(G.p.hand.includes(c)) act=G.p.field.length<5?'<button class="btn" data-a="play">この札を出す</button>':'<button class="btn" disabled>場がいっぱい（最大5体）</button>';
  else if(G.p.field.includes(c)) act='<button class="btn" data-a="atk">この妖怪で攻撃</button>';
 }
 return `${cardHTML(c,'big',true)}<div class="sx"><h3>${d.n}</h3>${infoHTML(c)}<div class="btns">${act}<button class="btn ghost" data-a="close">閉じる</button></div></div>`;
}
function stealHTML(){
 const c=UI.data.c,d=C[c.id];
 return `<div class="box"><h2>${G.e.name}が札を出した</h2>${cardHTML(c,'big',true)}<p class="fx"><b>${d.n}</b>（パワー${d.p}）${d.k.length?' / '+d.k.join('・'):''}</p>${d.fx?`<p class="fx">${fxText(d.fx)}</p>`:''}<p>憑依で奪いますか？（のこり${G.p.bugs}回）</p><div class="btns"><button class="btn" data-a="yes">憑依する</button><button class="btn ghost" data-a="no">見送る</button></div><p class="note">奪うと、プレイ効果もあなたが使えます。奪われた相手はもう1回手番になります。</p></div>`;
}
function render(){
 if(!G) return;
 $('#ebar').innerHTML=barHTML('e');
 $('#pbar').innerHTML=barHTML('p');
 const hit=G.hit&&Date.now()-G.hit.t<450?G.hit.sk:null;
 $('#ebar').classList.toggle('hit',hit==='e');
 $('#pbar').classList.toggle('hit',hit==='p');
 $('#ef').innerHTML=G.e.field.map(c=>cardHTML(c,cls(c))).join('')||'<span class="empty">相手の場</span>';
 $('#pf').innerHTML=G.p.field.map(c=>cardHTML(c,cls(c))).join('')||'<span class="empty">あなたの場（最大5体）</span>';
 $('#hand').innerHTML=G.p.hand.map(c=>cardHTML(c,cls(c))).join('')||'<span class="empty">手札なし</span>';
 $('#mid').innerHTML=midHTML();
 const sh=sheetHTML();
 $('#sheet').innerHTML=sh;
 $('#sheet').classList.toggle('on',!!sh);
 const m=$('#modal');
 if(UI.mode==='steal'){ m.innerHTML=stealHTML(); m.classList.add('on'); }
 else if(UI.modal){ m.innerHTML=UI.modal; m.classList.add('on'); }
 else { m.classList.remove('on'); m.innerHTML=''; }
}
