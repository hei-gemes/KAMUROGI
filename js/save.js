// セーブ：ローグライトの進み具合を、このブラウザ（localStorage）に保存する
// 保存するのは「どの戦いまで進んだか・デッキ・固定した札・お守り」と「今どの画面か」
// 設定（確認ダイアログのオン・オフ）は core.js で別に保存している
'use strict';

const SAVE_KEY='kamurogi-run';
const SAVE_VER=1;
// phase：map=マップ（デッキ編成もここ） reward=札を選ぶ画面 relic=お守りを選ぶ画面 battle=戦い
const PHASES=['map','reward','relic','battle'];

function saveRun(phase,extra){
 if(!RUN) return;
 const d={v:SAVE_VER,at:Date.now(),phase,run:{stage:RUN.stage,deck:RUN.deck.slice(),relic:RUN.relic,pins:RUN.pins.slice()}};
 if(phase==='reward') d.opts=rewardOpts.slice();
 if(phase==='battle'&&extra) d.battle=extra;
 try{ localStorage.setItem(SAVE_KEY,JSON.stringify(d)); }catch(e){}
}
function clearRun(){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} }

// 読み込み。中身がおかしいときは null（壊れたデータで止まらないように、1つずつ確かめる）
const okIds=a=>Array.isArray(a)&&a.length>0&&a.every(id=>typeof id==='string'&&C[id]);
function loadRun(){
 let d=null;
 try{ d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null'); }catch(e){ return null; }
 if(!d||d.v!==SAVE_VER||!PHASES.includes(d.phase)||!d.run) return null;
 const r=d.run;
 if(!okIds(r.deck)||!Number.isInteger(r.stage)||r.stage<0||r.stage>=STAGES.length) return null;
 const run={stage:r.stage,deck:r.deck.slice(),relic:RELICS.some(x=>x.id===r.relic)?r.relic:null,
  pins:(Array.isArray(r.pins)?r.pins:[]).filter((i,k,a)=>Number.isInteger(i)&&i>=0&&i<r.deck.length&&a.indexOf(i)===k).slice(0,PIN_MAX)};
 const out={phase:d.phase,run,opts:null,battle:null};
 if(d.phase==='reward') out.opts=okIds(d.opts)?d.opts.slice(0,3):null;
 if(d.phase==='battle'){
  const b=d.battle;
  out.battle=b&&okIds(b.pDeck)&&okIds(b.eDeck)&&(b.turn==='p'||b.turn==='e')?{turn:b.turn,pDeck:b.pDeck.slice(),eDeck:b.eDeck.slice()}:null;
 }
 // お守りはボス戦の前に選ぶもの。選び終えていたら、お守りの画面はマップに読み替える
 if(out.phase==='relic'&&(run.relic||run.stage!==2)) out.phase='map';
 return out;
}

// タイトルに出す「前回の続き」の説明
function saveLabel(s){
 const st=STAGES[s.run.stage];
 const where={map:'マップ',reward:'札を選ぶところ',relic:'お守りを選ぶところ',battle:'戦いの最初から'}[s.phase];
 return `${s.run.stage+1}戦目　${st.name}・${where}（デッキ${s.run.deck.length}枚）`;
}

function resumeRun(){
 const s=loadRun();
 if(!s){ showTitle(); return; }
 RUN=s.run;
 if(s.phase==='reward'){ if(s.opts) rewardOpts=s.opts; else rewardOpts=pickRewardOpts(); rewardSel=null; saveRun('reward'); drawReward(); }
 else if(s.phase==='relic'){ relicSel=null; saveRun('relic'); drawRelic(); }
 else if(s.phase==='battle') startBattle(s.battle);
 else showMap();
}
