// タップ操作と起動
'use strict';

/* ---------- タップ操作 ---------- */
function onTap(t){
 const go=t.dataset.go,a=t.dataset.a;
 if(t.dataset.pick){ rewardSel=t.dataset.pick; drawReward(); return; }
 if(t.dataset.relic){ RUN.relic=t.dataset.relic; showMap(); return; }
 if(go){
  if(go==='new') newRun();
  else if(go==='fight') startBattle();
  else if(go==='deck') openModal(deckHTML());
  else if(go==='take'){ if(rewardSel){ RUN.deck.push(rewardSel); afterReward(); } }
  else if(go==='skip') afterReward();
  else if(go==='title') showTitle();
  return;
 }
 if(a){
  if(a==='help') return openModal(rulesHTML());
  if(a==='log') return openModal(`<div class="box"><h2>記録</h2><ul class="lg">${G.log.slice().reverse().map(l=>`<li>${l}</li>`).join('')}</ul><div class="btns" style="margin-top:12px"><button class="btn" data-a="x">閉じる</button></div></div>`);
  if(a==='x') return closeModal();
  if(a==='close'){ UI.sel=null; UI.info=null; return render(); }
  if(a==='play'&&UI.mode==='act'&&UI.sel) return answer({t:'play',u:UI.sel});
  if(a==='atk'&&UI.mode==='act'&&UI.sel) return answer({t:'atk',u:UI.sel});
  if(a==='none'&&(UI.mode==='hunt'||UI.mode==='block')) return answer(null);
  if(a==='yes'&&(UI.mode==='steal'||UI.mode==='frenzy')) return answer(true);
  if(a==='no'&&(UI.mode==='steal'||UI.mode==='frenzy')) return answer(false);
  return;
 }
 if(t.dataset.u&&G){
  const u=+t.dataset.u;
  if(['target','hunt','block'].includes(UI.mode)&&UI.data.cs.includes(u)) return answer(u);
  if(UI.mode==='act'){ UI.sel=UI.sel===u?null:u; UI.info=null; return render(); }
  UI.info=UI.info===u?null:u; render();
 }
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-u],[data-a],[data-go],[data-pick],[data-relic]');
 if(t&&!t.disabled) onTap(t);
 else if(e.target.id==='modal'&&UI.modal) closeModal();
});
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-u]')){ e.preventDefault(); onTap(e.target); }
});
window.__dbg={get G(){return G;},get UI(){return UI;},get RUN(){return RUN;},answer,pw,has,C};

function start(data){ if(data&&data.run&&Array.isArray(data.run.deck)){ RUN=data.run; showMap(); } else showTitle(); }
window.claude?.hot?.snapshot?.(()=>({run:RUN}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
