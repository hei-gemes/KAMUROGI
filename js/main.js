// タップ操作と起動
'use strict';

// いちばん手前のダイアログを1つ閉じる
function closeTop(){
 const k=['menu','learn','look'].find(x=>UI[x]);
 if(k) UI[k]=null;
 return !!k;
}
const CAND_MODES=['target','hunt','block'];
function onTap(t){
 if(scr.inert&&scr.contains(t)) return; // 覚醒の演出のあいだ（js/yakoplus.js）は、うしろの画面を押せない
 const ds=t.dataset,go=ds.go,a=ds.a;
 // メニューのタブと札
 if(ds.tab){ UI.menu.tab=ds.tab; UI.menu.pick=null; UI.menu.pg=0; return render(); }
 if(ds.pg){ UI.menu.pg=+ds.pg; return render(); }
 if(ds.pace){ SETTINGS.pace=ds.pace; saveSettings(); return render(); }
 if(ds.mi){ UI.menu.pick=UI.menu.pick===ds.mi?null:ds.mi; return render(); }
 // マップ・「？」マス・報酬・お守り・神社
 if(ds.node!==undefined) return selectNode(+ds.node);
 if(ds.burn!==undefined){ evSel=evSel===ds.burn?null:ds.burn; const y=scr.scrollTop; drawEvent(); scr.scrollTop=y; return; }
 if(ds.pick){ const y=scr.scrollTop; rewardSel=rewardSel===ds.pick?null:ds.pick; drawReward(); scr.scrollTop=y; return; }
 if(ds.starter){ starterSel=ds.starter; const y=scr.scrollTop; drawStarter(); scr.scrollTop=y; return; }
 if(ds.charm){ charmSel=ds.charm; return drawCharm(); }
 if(ds.drop){ charmDrop=ds.drop; return drawCharm(); }
 if(ds.way) return pickWay(ds.way);
 if(ds.pin!==undefined) return togglePin(+ds.pin);
 if(ds.dsel!==undefined){ if(UI.mode==='disc') UI.data.at=+ds.dsel; return render(); }
 if(ds.step) return pickStep(ds.step);
 if(ds.look){ UI.look=ds.look; return renderModal(); }
 if(ds.copy) return copySpell(t,ds.copy.split(' ').map(spellMemo).join('\n'));
 if(ds.zcopy) return copySpell(t,zukanCopy());
 if(ds.zgo) return castZukan($('#zspell').value);
 if(ds.zk){ UI.menu.zk=ds.zk; UI.menu.zmsg=UI.menu.ztext=''; return render(); }
 if(ds.zoom){ UI.zoom={id:ds.zoom,v:+ds.zv,as:ds.zas}; return renderZoom(); }
 if(go){
  if(go==='new') newRun();
  else if(go==='cont') resumeRun();
  else if(go==='restart') askRestart();
  else if(go==='enter'){ if(mapSel!=null) enterNode(mapSel); }
  else if(go==='ev-take'){ if(evSel)gainCard(evSel,eventDone,RUN.ev.k==='shrine'); }
  else if(go==='ev-open') openEvent();
  else if(go==='ev-flip') flipCard();
  else if(go==='ev-leave'&&$('#spell')&&!$('#spell').value.trim()) eventDone();
  else if(go==='ev-leave') confirmThen('このまま進む？','ここでは何も受け取りません',eventDone,'進む');
  else if(go==='burn-ok'){ if(evSel!=null){ const i=+evSel; confirmThen('この札を手放す？',`「${C[RUN.deck[i]].n}」がデッキからなくなります`,()=>{ burnCard(i); eventDone(); },'手放す'); } }
  else if(go==='chant') chant();
  else if(go==='prank-ok') prank();
  else if(go==='tea-ok') drinkTea();
  else if(go==='ev-next') prankDone();
  else if(go==='jinja-ok') eventDone();
  else if(go==='way-ok') takeWay();
  else if(go==='way-back') backWay();
  else if(go==='take'){ if(rewardSel){ if(RUN.cleared) RUN.prize=rewardSel; gainCard(rewardSel,afterReward); } }
  else if(go==='skip') confirmThen('札を加えない？','今回は、札を受け取らずに進みます',afterReward,'加えない');
  else if(go==='review') openReview();
  else if(go==='review-end') closeReview();
  else if(go==='starter-ok') startRun();
  else if(go==='charm-ok') takeCharm();
  else if(go==='charm-no') endCharm();
  else if(go==='gate') showGate();
  else if(go==='gate-back') showEnd(true);
  else if(go==='yako') startYako();
  else if(go==='pick-no') dropPick();
  else if(go==='tatari-ok') takeTatari();
  else if(go==='gift-ok') gainCard(RUN.yako.q[0].id,nextStep);
  else if(go==='step-skip') confirmThen('受け取らずに進む？','ここでは何も起きません',nextStep,'進む');
  else if(go==='step-back'){ stepSel={}; scr.scrollTop=0; drawStep(); }
  else if(go==='kizami-ok') takeKizami();
  else if(go==='reroll-ok') confirmThen('引き直す？','今のキーワードか効果はなくなり、もとには戻せません',takeReroll,'引き直す');
  else if(go==='rolled-ok'){ const id=RUN.yako.q[0].id; nextStep(); showSpell(id); }
  else if(go==='pick-ok'){ if(stepSel.id) gainCard(stepSel.id,nextStep); }
  else if(go==='end-list'){ if(RUN.cleared) confirmThen('旅を終える？','この山札では、もう無限夜行に進めません',()=>showEnd(true,true),'終える'); else showEnd(false,true); }
  else if(go==='title') showTitle();
  else if(go==='suspend') suspendRun();
  else if(go==='quit') quitRun();
  return;
 }
 if(a){
  const m=UI.mode;
  switch(a){
   case 'menu':
    // 右上のアイコン：同じものをもう一度押したら閉じる。マップの画面では、今いるところへスクロール
    if(ds.nav&&UI.menu&&navOf(UI.menu.tab)===ds.nav) UI.menu=null;
    else if(ds.nav==='map'&&!G&&scr.querySelector('.map')){ UI.menu=null; render(); return scrollToHere(scr); }
    else UI.menu={tab:ds.t||'rules',pg:ds.p==='last'?HELP.rules.length-1:ds.p==='yako'?HELP.rules.findIndex(x=>x[0]==='無限夜行'):0,pick:null};
    return render();
   case 'x': closeTop(); return render();
   case 'cf-ok': { const f=UI.confirm&&UI.confirm.fn; UI.confirm=null; if(f) f(); return render(); }
   case 'cf-no': UI.confirm=null; return render();
   case 'close': UI.sel=null; UI.info=null; return render();
   case 'play': if(m==='act'&&UI.sel) answer({t:'play',u:UI.sel}); return;
   case 'atk': if(m==='act'&&UI.sel) answer({t:'atk',u:UI.sel}); return;
   case 'pick': if(CAND_MODES.includes(m)&&UI.sel) answer(UI.sel); return;
   case 'no-pick': if(m==='target'&&UI.data.skip){ const w=UI.data.skip; if(w===true) confirmThen('選ばない？','ここで終わります',()=>answer(null),'選ばない'); else confirmThen(w+'？','札を選ばずに進みます',()=>answer(null),w); } return;
   case 'disc-ok': if(m==='disc'&&UI.data.at!=null) answer(UI.data.at); return;
   case 'no-block': if(m==='block') confirmThen('ブロックしない？','ライフが1減ります',()=>answer(null),'ブロックしない'); return;
   case 'no-hunt': if(m==='hunt'){ if(UI.data.free) confirmThen('直接攻撃する？','幻影でブロックされないので、相手のライフが1減ります',()=>answer(null),'直接攻撃する'); else confirmThen('指名しない？',UI.data.sneak?'幻影を持つ札でブロックするかどうかを、相手が選びます':'ブロックするかどうかは相手が選びます',()=>answer(null),'指名しない'); } return;
   case 'fz-yes': if(m==='frenzy') confirmThen('もう一度攻撃する？','修羅で、同じ札がもう一度攻撃します',()=>answer(true),'攻撃する'); return;
   case 'fz-no': if(m==='frenzy') confirmThen('攻撃をやめる？','このまま手番を終えます',()=>answer(false),'やめる'); return;
   case 'steal-yes': if(m==='steal') confirmThen('憑依して奪う？',`憑依の残り：${G.p.bugs}回 → ${G.p.bugs-1}回`,()=>answer(true),'憑依する'); return;
   case 'steal-no': if(m==='steal') confirmThen('見送る？',`「${C[UI.data.c.id].n}」は${G.e.name}の場に出ます`,()=>answer(false),'見送る'); return;
   case 'unpeek': UI.peek=false; UI.info=null; return render();
  }
  return;
 }
 if(ds.u&&G){
  const u=+ds.u;
  const cand=CAND_MODES.includes(UI.mode)&&UI.data.cs.includes(u);
  // 自分の手番の札・選べる候補 → 選択（シートの決定ボタンで確定）／それ以外 → 詳細を見るだけ
  if(UI.mode==='act'||cand){ UI.sel=UI.sel===u?null:u; UI.info=null; }
  else { UI.info=UI.info===u?null:u; UI.sel=null; }
  render();
 }
}

const TAPPABLE='[data-u],[data-a],[data-go],[data-pick],[data-charm],[data-drop],[data-tab],[data-pg],[data-pace],[data-mi],[data-pin],[data-way],[data-starter],[data-node],[data-burn],[data-look],[data-step],[data-dsel],[data-zoom],[data-copy],[data-zcopy],[data-zgo],[data-zk]';
document.addEventListener('click',e=>{
 // 大きな表示は、どこをタップしても閉じる
 if(UI.zoom){ e.stopPropagation(); UI.zoom=null; return renderZoom(); }
 const t=e.target.closest(TAPPABLE);
 if(t){ if(!t.disabled) onTap(t); return; }
 // ダイアログの外側（暗いところ）をタップ
 if(e.target.id==='modal'){
  if(UI.confirm){ UI.confirm=null; return render(); }
  if(!closeTop()&&G&&UI.mode==='steal') UI.peek=true;
  render();
  return;
 }
 // 詳細シートの外側をタップ → シートを閉じる
 if(e.target.closest('#sheet,#modal')) return;
 if($('#sheet').classList.contains('pk')) return dropPick();
 if(UI.sel||UI.info){ UI.sel=null; UI.info=null; render(); }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&(e.target.id==='spell'||e.target.id==='zspell')){ e.preventDefault(); onTap(e.target.nextElementSibling); return; }
 if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-u],[data-starter]')){ e.preventDefault(); onTap(e.target); }
 if(e.key==='Escape'){
  if(UI.zoom){ UI.zoom=null; return renderZoom(); }
  if(UI.confirm) UI.confirm=null; else if(closeTop()); else if($('#sheet').classList.contains('pk')) dropPick(); else { UI.sel=null; UI.info=null; }
  render();
 }
});
document.addEventListener('change',e=>{
 if(e.target.id==='opt-confirm'){ SETTINGS.confirm=e.target.checked; saveSettings(); }
 if(e.target.id==='opt-nofx'){ SETTINGS.fx=!e.target.checked; saveSettings(); applyFx(); }
});
// iPhoneのSafariは2本指の拡大を許す設定がhtml側では効かないので、ここでも止める（2回タップの拡大と文字選択は base.css）
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
// 長押しで出るメニューを止める。呪文の表示と入力欄では、コピーや貼り付けのために出す
document.addEventListener('contextmenu',e=>{ if(!e.target.closest('input,textarea,.spl')) e.preventDefault(); });
window.__dbg={get G(){return G;},get UI(){return UI;},get RUN(){return RUN;},answer,pw,has,atkStop,C};

// 起動するとタイトル画面。セーブがあれば、タイトルに「つづきから」が出る
function start(data){
 if(data&&data.run&&okIds(data.run.deck)&&data.run.map){ RUN=data.run; RUN.pins=RUN.pins||[]; showMap(); }
 else showTitle();
}
window.claude?.hot?.snapshot?.(()=>({run:RUN}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
preloadImgs(); // 画像の先読み（assets.js）
