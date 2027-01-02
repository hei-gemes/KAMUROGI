// セーブ：ローグライトの進み具合を、このブラウザ（localStorage）に保存する
// 保存するのは「何階か（無限夜行なら何戦目か）・マップと通った道・デッキ・神社で固定した札・お守りとその枠・引き継ぐ憑依」と「今どの画面か」
// 設定（確認ダイアログのオン・オフ）は core.js で別に保存している
'use strict';

const SAVE_KEY='kamurogi-run';
// 2＝分岐マップになった形。1（3連戦のころ）のセーブは読み込まない
const SAVE_VER=3;
// phase：map=マップ reward=札を選ぶ画面 charm=お守りを選ぶ画面 battle=戦い event=「？」マスと神社 yako=無限夜行の祟り・刻み
const PHASES=['map','reward','charm','battle','event','yako'];
const EV_KINDS=Object.keys(EVENTS);
const EV_CARDS=['rare']; // 札がもらえるできごと（opts に札が入る）

function saveRun(phase,extra){
 if(!RUN) return;
 const d={v:SAVE_VER,at:Date.now(),phase,run:JSON.parse(JSON.stringify(RUN))};
 if(phase==='reward') { d.opts=rewardOpts.slice(); d.last=lastG; }
 if(phase==='battle'&&extra) d.battle=extra;
 try{ localStorage.setItem(SAVE_KEY,JSON.stringify(d)); }catch(e){}
}
function clearRun(){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} }

// 読み込み。中身がおかしいときは null（壊れたデータで止まらないように、1つずつ確かめる）
// 変わり札の id は、ここで regCard が中身を読み取って C に登録する
const okIds=a=>Array.isArray(a)&&a.length>0&&a.every(regCard);
const okInt=(i,max)=>Number.isInteger(i)&&i>=0&&i<max;
// 勝ったときの場の写し。おかしいところがあれば使わない（見返すボタンが出ないだけで、報酬は選べる）
function okLast(g){
 const ids=a=>Array.isArray(a)&&a.every(regCard),cs=a=>Array.isArray(a)&&a.every(c=>c&&regCard(c.id)&&(!c.real||regCard(c.real)));
 return !!g&&Array.isArray(g.log)&&ids(g.rest)&&[g.p,g.e].every(s=>s&&cs(s.hand)&&cs(s.field)&&ids(s.deck)&&ids(s.disc)&&ids(s.gone));
}
const okYako=y=>!!y&&okInt(y.s,1e6)&&okInt(y.n,1e6);
// 祟りは、今もあるものだけを引きつぐ（なくした「敵の憑依が増える」「自分の憑依が減る」は消え、褒美の札は手元に残る）
//   前の版（v なし）では、深い所の敵の強さは必ず選ぶ祟りの分だった。今はひとりでに強くなるので、二重にならないように、その分だけ祟りを軽くする
function loadYako(y){
 const n=(x,d=0)=>okInt(x,1e6)?x:d,t={};
 for(const x of TATARI) if(y.t&&okInt(y.t[x.id],1000)) t[x.id]=Math.min(x.max,y.t[x.id]);
 const okStep=s=>s&&({tatari:()=>Array.isArray(s.o)&&s.o.length>0,gift:()=>regCard(s.id),pick:()=>okIds(s.o),kizami:()=>true,reroll:()=>true,rolled:()=>regCard(s.id)}[s.k]||(()=>false))();
 if(y.v!==YAKO_VER){ const late=yakoLate(y.n); for(const k of ['life','up']) if(t[k]) t[k]=Math.max(0,t[k]-late[k]); }
 return {s:y.s,n:y.n,best:n(y.best),v:YAKO_VER,j:n(y.j),sure:y.sure===true,q:Array.isArray(y.q)?y.q.filter(okStep):[],t};
}
const okPins=(p,deck,max)=>(Array.isArray(p)?p:[]).filter((i,k,a)=>okInt(i,deck.length)&&a.indexOf(i)===k).slice(0,max);
function okMap(m){
 if(!m||!FOES[m.boss]||!Array.isArray(m.nodes)||m.nodes.length<2) return false;
 const L=m.nodes.length;
 return m.nodes.every((n,i)=>n&&Number.isInteger(n.r)&&Number.isInteger(n.c)&&NODE[n.t]&&Array.isArray(n.nx)&&n.nx.every(j=>okInt(j,L)&&j>i))
  &&m.nodes[L-1].t==='boss';
}
function loadRun(){
 let d=null;
 try{ d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null'); }catch(e){ return null; }
 if(!d||d.v!==SAVE_VER||!d.run) return null;
 // 前の版の、1階のボスのあとにお守りを選ぶ画面。今はないので、マップから再開する
 if(d.phase==='relic') d.phase='map';
 if(!PHASES.includes(d.phase)) return null;
 const r=d.run;
 if(!okIds(r.deck)||!okInt(r.floor,FLOORS)||!okMap(r.map)) return null;
 const L=r.map.nodes.length;
 const path=Array.isArray(r.path)?r.path.filter(i=>okInt(i,L)):[];
 const pos=okInt(r.pos,L)?r.pos:null;
 const run={floor:r.floor,map:r.map,pos,path:pos==null?[]:path,deck:r.deck.slice(),charms:(Array.isArray(r.charms)?r.charms:[]).filter((id,i,a)=>CHARMS.some(x=>x.id===id)&&a.indexOf(id)===i).slice(0,CHARM_MAX+(r.slot===true?1:0)+(okYako(r.yako)?1:0)),yako:okYako(r.yako)?loadYako(r.yako):null,slot:r.slot===true,carry:r.carry===true,
  foe:FOES[r.foe]?r.foe:null,met:Array.isArray(r.met)?r.met.filter(id=>FOES[id]):[],job:JOBS[r.job]?r.job:null,jobs:Array.isArray(r.jobs)?r.jobs.filter(id=>JOBS[id]):[],kind:NODE[r.kind]?r.kind:null,ev:null,warm:!!r.warm,lastEv:EV_KINDS.includes(r.lastEv)?r.lastEv:null,cleared:!!r.cleared&&d.phase==='reward',found:okIds(r.found)?r.found.filter(isRnd):r.deck.filter(isRnd)};
 const pmax=PIN_MAX+(run.charms.includes('enmusubi')?1:0);
 run.pins=okPins(r.pins,r.deck,pmax);
 const out={phase:d.phase,run,opts:null,battle:null,last:null};
 if(d.phase==='reward'){ out.opts=okIds(d.opts)?d.opts.slice(0,3):null; out.last=okLast(d.last)?d.last:null; }
 if(d.phase==='battle'){
  const b=d.battle;
  out.battle=b&&okIds(b.pDeck)&&okIds(b.eDeck)&&(b.turn==='p'||b.turn==='e')?{turn:b.turn,pDeck:b.pDeck.slice(),eDeck:b.eDeck.slice()}:null;
  if(!run.foe||!run.kind||pos==null) out.phase='map';
 }
 if(d.phase==='event'){
  const e=r.ev;
  // いたずら：対象の札と、変わったあとの札がそろっているか
  const okPrank=e&&(e.k!=='prank'||okInt(e.at,r.deck.length)&&regCard(e.to));
  if(e&&e.k==='jinja'&&e.from!=='charm'&&pos!=null) { // way：pin=札を固定する slot=枠を増やしたあと。old は、選び直すときに戻す固定
   run.ev={k:'jinja',seen:!!e.seen};
   if(e.way==='pin'||e.way==='slot'&&run.slot) run.ev.way=e.way;
   if(run.ev.way==='pin'&&Array.isArray(e.old)) run.ev.old=okPins(e.old,r.deck,pmax);
  }
  else if(e&&e.k==='jinja'&&e.from==='charm'&&run.charms.includes('enmusubi')) run.ev={k:'jinja',from:'charm',way:'pin',seen:true}; // 縁結びの糸をもらって、固定する札を選んでいるところ（ボスのあとは pos がない）
  else if(e&&okPrank&&EV_KINDS.includes(e.k)&&(!EV_CARDS.includes(e.k)||okIds(e.opts))&&(pos!=null||CHANT_AFTER.includes(e.from))) run.ev={k:e.k,from:CHANT_AFTER.includes(e.from)?e.from:null,tale:okInt(e.tale,RND_TALES.length)?e.tale:0,open:!!e.open,seen:!!e.seen||!!e.open,opts:EV_CARDS.includes(e.k)?e.opts.slice(0,2):e.k==='shrine'&&okIds(e.opts)?e.opts.slice(0,1):null,...(e.k==='prank'?{at:e.at,to:e.to}:{})};
  else out.phase='map';
 }
 const co=CHARMS.map(x=>x.id).filter(x=>Array.isArray(r.charmOpts)&&r.charmOpts.includes(x)&&!run.charms.includes(x));
 run.charmOpts=co.length?co:null;
 if(out.phase==='yako'&&!(run.yako&&run.yako.q.length)) out.phase='map';
 // お守りの候補がなければ、お守りの画面はマップに読み替える
 if(out.phase==='charm'&&!run.charmOpts) out.phase='map';
 return out;
}

// タイトルに出す「前回の続き」の説明
function saveLabel(s){
 const r=s.run,where={map:'マップ',reward:'札を選ぶところ',charm:'お守りを選ぶところ',yako:r.yako&&r.yako.q.length?{tatari:'祟りを選ぶところ',gift:'札をもらうところ',pick:'札を選ぶところ',kizami:'力を刻むところ',reroll:'力を引き直すところ',rolled:'引き直した札を見るところ'}[r.yako.q[0].k]:'',battle:'戦いの最初から',event:r.ev&&r.ev.k==='jinja'?(r.ev.from?'固定する札を選ぶところ':'神社'):r.ev&&r.ev.from?'呪文を唱えるところ':'「？」のマス'}[s.phase];
 const at=r.pos==null?'入口':r.map.nodes[r.pos].t==='boss'?'ヌシ':`${r.map.nodes[r.pos].r+1}マス目`;
 return `${r.yako?`無限夜行 ${r.yako.n+1}戦目`:`${r.floor+1}階・${at}`}・${where}（デッキ${r.deck.length}枚）`;
}

function resumeRun(){
 const s=loadRun();
 if(!s){ showTitle(); return; }
 RUN=s.run; mapSel=null; lastG=s.last;
 // 選びかけの祟りに、もうないものがまざっていたら、候補を引き直す
 if(RUN.yako) for(const q of RUN.yako.q) if(q.k==='tatari'&&!q.o.every(id=>TATARI.some(x=>x.id===id))) q.o=rollTatari();
 if(s.phase==='reward'){ if(s.opts) rewardOpts=s.opts; else rewardOpts=makeReward(RUN.kind); rewardSel=null; saveRun('reward'); drawReward(); }
 else if(s.phase==='charm'){ charmSel=charmDrop=null; saveRun('charm'); drawCharm(); }
 else if(s.phase==='yako') goMap();
 else if(s.phase==='battle') startBattle(s.battle);
 else if(s.phase==='event'){ evSel=null; evMsg=''; saveRun('event'); drawEvent(); }
 else showMap();
}
