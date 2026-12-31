// 分岐マップ：マップを作る、マップ画面、マスに入る、「？」マスのできごと
// 1階は MAP_ROWS マス＋ボス。下から上へ進み、つながっているマスにだけ進める
'use strict';

let mapSel=null,evSel=null,evMsg='';
// 重みつきで1つ選ぶ（{a:50,b:30} → 'a' か 'b'）
function wpick(w){
 const ks=Object.keys(w).filter(k=>w[k]>0);
 let x=Math.random()*ks.reduce((t,k)=>t+w[k],0);
 for(const k of ks){ x-=w[k]; if(x<0) return k; }
 return ks[ks.length-1];
}
const pickOf=a=>a[rnd(a.length)];

/* ---------- マップを作る ---------- */
// 下の段から上の段へ、道を MAP_PATHS 本ひく。道どうしは交差しない（スレスパと同じ考え方）
// できあがり：{boss:敵id, nodes:[{r:段, c:列, t:種類, nx:[次のマスの番号]}]}（最後がボス）
// yk＝無限夜行の、短い夜のマップ（js/yako.js の YK）
function genMap(floor,yk){
 const R=yk?YK.rows:MAP_ROWS,W=MAP_COLS,edges=[],cells=new Set();
 const crosses=(r,a,b)=>edges.some(([er,x,y])=>er===r&&(x-a)*(y-b)<0);
 let first=-1;
 for(let p=0;p<(yk?YK.paths:MAP_PATHS);p++){
  let c=rnd(W);
  if(p===1) while(c===first) c=rnd(W); // 入口は2か所以上
  if(p===0) first=c;
  cells.add(c);
  for(let r=0;r<R-1;r++){
   const opts=[c-1,c,c+1].filter(d=>d>=0&&d<W&&!crosses(r,c,d));
   const d=pickOf(opts);
   if(!edges.some(([er,x,y])=>er===r&&x===c&&y===d)) edges.push([r,c,d]);
   c=d; cells.add((r+1)*W+c);
  }
 }
 const nodes=[...cells].sort((a,b)=>a-b).map(k=>({r:Math.floor(k/W),c:k%W,t:'zako',nx:[]}));
 const idOf=(r,c)=>nodes.findIndex(n=>n.r===r&&n.c===c);
 for(const [r,a,b] of edges) nodes[idOf(r,a)].nx.push(idOf(r+1,b));
 const boss=nodes.length;
 for(const n of nodes) if(n.r===R-1) n.nx.push(boss);
 nodes.push({r:R,c:-1,t:'boss',nx:[]});
 // マスの種類を決める。1マス目はザコ戦、ボスの1つ手前は神社。エリートと神社は決まった段から、2連続にはしない
 const parents=i=>nodes.filter(n=>n.nx.includes(i));
 const eliteOk=(n,i)=>n.r+1>=(yk?YK.eliteFrom:ELITE_FROM[floor])&&!parents(i).some(p=>p.t==='elite');
 nodes.forEach((n,i)=>{
  if(n.t==='boss'||n.r===0) return;
  if(n.r===R-1){ n.t=yk&&Math.random()<0.5?'event':'jinja'; return; }
  if(yk){ n.t=wpick({...YK.w,elite:eliteOk(n,i)?YK.w.elite:0}); return; }
  const jinjaOk=n.r+1>=JINJA_FROM&&n.r<R-2&&!parents(i).some(p=>p.t==='jinja');
  n.t=wpick({...NODE_W,elite:eliteOk(n,i)?NODE_W.elite:0,jinja:jinjaOk?NODE_W.jinja:0});
 });
 // エリートが1つもなければ、1つ置く
 if(!nodes.some(n=>n.t==='elite')){
  const cs=nodes.map((n,i)=>i).filter(i=>!['boss','jinja'].includes(nodes[i].t)&&nodes[i].r>0&&nodes[i].r<R-1&&eliteOk(nodes[i],i)&&!nodes[i].nx.some(j=>nodes[j].t==='elite'));
  if(cs.length) nodes[pickOf(cs)].t='elite';
 }
 return {boss:yk?freshFoe(ENC_YAKO.boss):pickOf(ENC.boss[floor]),nodes};
}
function newFloor(){ RUN.map=genMap(RUN.floor,!!RUN.yako); RUN.pos=null; RUN.path=[]; }
// 今進めるマスの番号
function reachable(){
 const ns=RUN.map.nodes;
 return RUN.pos==null?ns.map((n,i)=>i).filter(i=>ns[i].r===0):ns[RUN.pos].nx;
}

/* ---------- マップ画面 ---------- */
const ROW_H=66;
// 背景の絵（img/bg-map.webp）の見せ場：上は山と鳥居、下は里。マスで隠れないように、上下をあけておく（px）
const MAP_TOP=96,MAP_BOTTOM=44;
// マップの下に出すマークの説明の高さ（css/screens.css の .mbar とそろえる）
const LEGEND_H=60;
// マスの絵（img/map/<種類>.webp、今いるマスはカラス crow）
const nodeIcon=k=>`<img src="img/map/${k}.webp" alt="" draggable="false">`;
// 線を止めるところ（マスのまんなかからの長さ、px）。絵に線がかからないようにする
const nodeR=(n,st)=>n.t==='boss'?36:st==='cur'?25:st==='reach'?23:st==='done'?13:19;
// 通った道につける、カラスの足跡。from から to（横は%、縦はpx）へ、左右の足を交互に置く
// 向きと間隔は、マップの幅が390pxのときの長さで決める（幅が少し違っても見た目はほぼ同じ）
function crowSteps(x1,y1,x2,y2){
 const dx=(x2-x1)*3.9,dy=y2-y1,len=Math.hypot(dx,dy),a=14,b=len-21; // 両はしは、マスの絵のぶんあける
 const n=Math.max(2,Math.round((b-a)/9)+1),deg=Math.atan2(dx,-dy)*180/Math.PI;
 return Array.from({length:n},(_,i)=>{
  const t=(a+(b-a)*i/(n-1))/len;
  return `<i class="ft" style="left:${(x1+(x2-x1)*t).toFixed(2)}%;top:${(y1+dy*t).toFixed(1)}px;transform:rotate(${deg.toFixed(1)}deg) translateX(${i%2?2.5:-2.5}px)"></i>`;
 }).join('');
}
// マップを見せられる高さ（画面から、上の帯をのぞいた分）
const viewH=()=>{ const a=$('#app'); return a.clientHeight-parseFloat(getComputedStyle(a).paddingTop)-$('#nav').offsetHeight; };
// view＝見るだけ（右上のアイコンから開いたとき。マスは選べない）
function mapHTML(view){
 // 段の数は、今のマップから数える（前の版のセーブは段が少ない）。画面が縦に長いときは、段の間を広げて画面いっぱいにする
 const ns=RUN.map.nodes,R=ns[ns.length-1].r+1,reach=reachable();
 const rowH=Math.max(ROW_H,Math.min(ROW_H*(RUN.yako?2.4:1.5),(viewH()-MAP_TOP-MAP_BOTTOM-LEGEND_H)/R)),H=Math.round(MAP_TOP+R*rowH+MAP_BOTTOM);
 // 少しだけ左右にずらして、手書きの地図っぽくする
 const X=(n,i)=>n.t==='boss'?50:(n.c+0.5)*100/MAP_COLS+((i*37)%7-3)*1.1;
 const Y=n=>H-MAP_BOTTOM-rowH/2-n.r*rowH;
 const stOf=i=>RUN.path.includes(i)?(i===RUN.pos?'cur':'done'):reach.includes(i)?'reach':'';
 const walked=(a,b)=>{const k=RUN.path.indexOf(a);return k>=0&&RUN.path[k+1]===b;};
 let steps='';
 const lines=ns.flatMap((n,i)=>n.nx.map(j=>{
  const p=[X(n,i),Y(n),X(ns[j],j),Y(ns[j])];
  if(walked(i,j)){ steps+=crowSteps(...p); return ''; }
  // 両はしを、マスの絵のぶん短くする（長さは crowSteps と同じく幅390pxで考える）
  const dx=p[2]-p[0],dy=p[3]-p[1],len=Math.hypot(dx*3.9,dy),a=nodeR(n,stOf(i))/len,b=1-nodeR(ns[j],stOf(j))/len,at=t=>[(p[0]+dx*t).toFixed(2),(p[1]+dy*t).toFixed(1)],[x1,y1]=at(a),[x2,y2]=at(b);
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${RUN.pos===i?'nx':''}" vector-effect="non-scaling-stroke"/>`;
 })).join('');
 const btns=ns.map((n,i)=>{
  const st=stOf(i);
  const lab=`${n.t==='boss'?'ヌシ：'+FOES[RUN.map.boss].name:NODE[n.t].n}${st==='reach'?'（進める）':st==='cur'?'（今いるところ）':''}`;
  return `<button class="mn ${n.t} ${st}${!view&&mapSel===i?' on':''}" style="left:${X(n,i)}%;top:${Y(n)}px" ${st==='reach'&&!view?`data-node="${i}"`:'tabindex="-1"'} aria-label="${lab}">${nodeIcon(st==='cur'?'crow':n.t)}</button>`;
 }).join('');
 return `<div class="map${view?' view':''}${RUN.yako?' yako':''}" style="height:${H}px"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${steps}${btns}</div>`;
}
const legendHTML=()=>`<ul class="legend">${Object.keys(NODE).map(k=>`<li>${nodeIcon(k)}${NODE[k].m||NODE[k].n}</li>`).join('')}</ul>`;
// 今いるマス（まだなら進めるマス）が見えるところまで、box の中をスクロール
function scrollToHere(box){
 const el=box.querySelector('.map .mn.on')||box.querySelector('.map .mn.reach')||box.querySelector('.map .mn.cur');
 if(el){ const r=el.getBoundingClientRect(),s=box.getBoundingClientRect(); box.scrollTop+=r.top-s.top-s.height*0.45; }
}
function showMap(){
 G=null;
 const reach=reachable();
 if(!reach.includes(mapSel)) mapSel=null;
 saveRun('map');
 renderNav(); // 上の帯の高さが決まってから、マップの高さを計算する
 const boss=FOES[RUN.map.boss],n=mapSel!=null?RUN.map.nodes[mapSel]:null;
 // 下の帯：ふだんはマークの説明だけ。マスを選ぶと、そのマスの説明と「進む」ボタンに変わる
 const bar=n?`<div><b>${n.t==='boss'?`ヌシ：${boss.name}`:NODE[n.t].n}</b><p>${n.t==='boss'?boss.desc+'。':NODE[n.t].d}</p></div><button class="btn" data-go="enter">進む</button>`:legendHTML();
 showScreen(`<div class="mapw">${mapHTML()}<div class="mbar">${bar}</div></div>`,'mp');
 // 進めるマスが見えるところまでスクロール
 scrollToHere(scr);
}
function selectNode(i){
 if(!reachable().includes(i)) return;
 mapSel=mapSel===i?null:i;
 const y=scr.scrollTop; showMap(); scr.scrollTop=y;
 // 選んだマスが、下の帯に隠れないように
 const el=scr.querySelector('.mn.on');
 if(el) scr.scrollTop+=Math.max(0,el.getBoundingClientRect().bottom+14-scr.querySelector('.mbar').getBoundingClientRect().top);
}

/* ---------- マスに入る ---------- */
// ザコ戦の敵：1階の1マス目は ENC.first、そこからだんだん強くなる
function zakoFoe(n){
 if(RUN.yako) return freshFoe(ENC_YAKO.zako);
 if(RUN.floor===0) return freshFoe(n.r===0?ENC.first:n.r<=2?ENC.zako[0]:ENC.zako[1]);
 return freshFoe(ENC.zako[Math.min(RUN.floor+1,ENC.zako.length-1)]);
}
// list から敵を選ぶ。この旅でまだ戦っていない敵（RUN.met にない敵）が先。全員と戦ったら、直前の敵だけさけて、もう一周する
// key＝選んだものを覚えておく場所（met=敵 jobs=ザコの肩書き）
function freshOf(key,list){
 let l=list.filter(id=>!RUN[key].includes(id));
 if(!l.length){ const last=RUN[key].filter(id=>list.includes(id)).pop(); RUN[key]=RUN[key].filter(id=>!list.includes(id)); l=list.filter(id=>id!==last); }
 const id=pickOf(l.length?l:list);
 RUN[key].push(id);
 return id;
}
const freshFoe=list=>freshOf('met',list);
function enterNode(i){
 if(!reachable().includes(i)) return;
 const n=RUN.map.nodes[i];
 mapSel=null;
 RUN.pos=i; RUN.path.push(i); RUN.kind=n.t;
 if(n.t==='event') return startEvent();
 if(n.t==='jinja') return startJinja();
 RUN.foe=n.t==='boss'?RUN.map.boss:n.t==='elite'&&RUN.yako&&meetPast()?'past':n.t==='elite'?freshFoe(RUN.yako?ENC_YAKO.elite:ENC.elite[RUN.floor]):zakoFoe(n);
 RUN.job=n.t==='zako'?freshOf('jobs',Object.keys(JOBS)):null;
 startBattle();
}

/* ---------- 神社（戦いで必ず使う札を決めるか、お守りの枠を増やす） ---------- */
// 「？」マスと同じように、まず背景の絵と短い文（EV_INTRO）を見せる
function startJinja(){ jinjaSel=null; RUN.ev={k:'jinja'}; saveRun('event'); drawEvent(); }
// 選んでいる途中のもの（'pin'=札を固定する 'slot'=お守りの枠を増やす）
let jinjaSel=null;
const slotEmpty='<span class="chi slot" aria-hidden="true"></span>';
// 枠をまだ増やしていなければ、先にどちらかを選ぶ。もう増やした旅では、すぐに札の固定へ進む
function drawJinja(){
 const ev=RUN.ev;
 if(ev.way==='slot') return showScreen(`<div class="wrap ev"><div class="pn"><h2>枠が増えた</h2><p class="lead">これからこの旅のあいだ、お守りを${charmMax()}つまで持てる。</p><div class="slots">${RUN.charms.map(charmIcon).join('')}${slotEmpty.repeat(charmMax()-RUN.charms.length)}</div></div><div class="btns"><button class="btn" data-go="jinja-ok">神社を出る</button></div></div>`,'evbg ev-jinja');
 if(!RUN.slot&&ev.way!=='pin') return drawJinjaWay();
 drawPins();
}
function drawJinjaWay(){
 const row=(k,ic,n,d)=>`<button class="rel${jinjaSel===k?' on':''}" data-way="${k}" aria-pressed="${jinjaSel===k}">${ic}<span><b>${n}</b><span>${d}</span></span></button>`;
 const top=RUN.pins.length?RUN.deck[RUN.pins[0]]:RUN.deck.slice().sort((a,b)=>C[b].p-C[a].p)[0];
 showScreen(`<div class="wrap ev"><div class="pn"><h2>神社</h2><p class="lead">願いごとを、どちらか1つ選べる。</p></div><div class="ways">${row('pin',`<span class="wic">${cardHTML(def(top),'pin',true)}</span>`,'札を固定する',`戦いで必ず使う札を、${pinMax()}枚まで決める。${RUN.pins.length?`今は${RUN.pins.length}枚を固定中で、選び直せる。`:''}`)}${row('slot',`<span class="wic">${slotEmpty}</span>`,'お守りの枠を増やす',`持てるお守りが、${CHARM_MAX}つから${CHARM_MAX+1}つになる。1回の旅で1度だけ。${RUN.pins.length?'固定中の札は、そのまま残る。':'札の固定は、次の神社までできない。'}`)}</div><div class="btns"><button class="btn" data-go="way-ok" ${jinjaSel?'':'disabled'}>${jinjaSel==='slot'?'枠を増やす':jinjaSel==='pin'?'札を選ぶ':'どちらかを選ぶ'}</button></div></div>`,'evbg ev-jinja');
}
function pickWay(k){ jinjaSel=k; const y=scr.scrollTop; drawJinja(); scr.scrollTop=y; }
function takeWay(){
 const ev=RUN.ev;
 if(!ev||ev.k!=='jinja'||ev.way||RUN.slot||!jinjaSel) return;
 ev.way=jinjaSel;
 if(jinjaSel==='slot') RUN.slot=true; else ev.old=RUN.pins.slice();
 saveRun('event'); drawEvent();
}
// 札を固定する画面から、選ぶところへ戻る。両方はもらえないように、固定は神社に入る前に戻す
function backWay(){
 const ev=RUN.ev;
 if(!ev||ev.k!=='jinja'||ev.way!=='pin'||!ev.old) return;
 RUN.pins=ev.old; delete ev.old; delete ev.way;
 saveRun('event'); drawEvent();
}
function drawPins(){
 const pins=RUN.pins,full=pins.length>=pinMax(),size=deckSize(),charm=RUN.ev.from==='charm'; // charm＝縁結びの糸をもらったとき
 const rows=RUN.deck.map((id,i)=>({id,i})).sort((x,y)=>C[x.id].p-C[y.id].p||x.i-y.i);
 showScreen(`<div class="wrap ev"><div class="pn"><h2>${charm?'縁結びの糸':'神社'}</h2><p class="lead">${charm?'糸で札との縁を結び':'お参りすると'}、札を${pinMax()}枚まで固定できる。固定した札は、戦いで使う${size}枚に必ず入る。次の神社で選び直せる。</p>${RUN.deck.length<=size?`<p class="hint">今はデッキが${RUN.deck.length}枚なので、毎回すべての札を使う。札が増えると、固定が効いてくる。</p>`:''}</div><ul class="dl">${rows.map(({id,i})=>{const d=C[id],on=pins.includes(i);return `<li>${cardHTML(def(id),on?'pin':'',true)}<div class="dt"><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p>${d.fx?`<p>${fxText(d.fx)}</p>`:''}</div><button class="btn pinb${on?'':' ghost'}" data-pin="${i}" aria-pressed="${on}" ${!on&&full?'disabled':''}>${on?'固定中':'固定する'}</button></li>`;}).join('')}</ul><div class="btns mapbar"><b class="pc">固定 ${pins.length} / ${pinMax()}</b><button class="btn" data-go="jinja-ok">${charm?'先へ進む':'神社を出る'}</button>${RUN.ev.old?'<button class="btn ghost" data-go="way-back">選び直す</button>':''}</div></div>`,charm?'win':'evbg ev-jinja');
}
function togglePin(i){
 const p=RUN.pins,k=p.indexOf(i);
 if(!RUN.ev||RUN.ev.k!=='jinja'||!RUN.slot&&RUN.ev.way!=='pin') return;
 if(k>=0) p.splice(k,1); else if(p.length<pinMax()) p.push(i);
 saveRun('event');
 const y=scr.scrollTop; drawJinja(); scr.scrollTop=y;
}

/* ---------- 「？」マス ---------- */
function startEvent(){
 const w={...EVENTS},tg=RUN.deck.map((id,i)=>i).filter(i=>!isRnd(RUN.deck[i])); // いたずらされるのは、普通の札だけ
 const skip=k=>{ w.prank+=w[k]; w[k]=0; }; // 今は起こせないものは、いたずらに回す（変わり札が出やすくならないように）
 if(RUN.deck.length<=10) skip('burn'); // デッキが10枚以下なら手放せない
 if(RUN.warm) skip('tea'); // 茶屋のぬくもりは重ねられない
 if(!tg.length) w.prank=0;
 if(RUN.lastEv) w[RUN.lastEv]=0; // 直前の「？」と同じできごとは出さない
 const k=RUN.lastEv=wpick(w);
 RUN.ev={k,tale:rnd(RND_TALES.length),open:false,opts:k==='rare'?[rollCard('event')]:null};
 // どの札が何に変わるかは、入ったときに決めておく（閉じて開いても、選び直しにならないように）
 if(k==='prank'){ const at=pickOf(tg); RUN.ev.at=at; RUN.ev.to=Math.random()<PRANK_RARE?rollCard('boss'):pickOf(Object.keys(C).filter(id=>id!==RUN.deck[at])); }
 evSel=null; evMsg='';
 saveRun('event');
 drawEvent();
}
// 入ったときに見せる、背景の絵と短い文。ボタン（go）を押すと、選ぶ画面に進む
const EV_INTRO={
 rare:{n:'裏向きの札',go:'札に近づく'}, // 文は RND_TALES のどれか
 burn:{n:'お焚き上げ',t:'山あいの寺で、火が静かに燃えている。役目を終えた札を天へ還す、お焚き上げの火だという。',go:'札を選ぶ'},
 prank:{n:'座敷童子のいたずら',t:'古い屋敷の座敷。誰もいないはずなのに、手まりがひとつ、ころころと転がってきた。くすくすと笑う声がする。',go:'声のするほうへ'},
 tea:{n:'茶屋でひと休み',t:'日の暮れた峠に、提灯がひとつ灯っている。「お疲れでしょう。お茶をどうぞ」と、奥から声がした。',go:'腰をおろす'},
 shrine:{n:'古い祠',t:'森の奥に、苔むした祠がある。閉じた扉のすき間から、淡い光がもれている。',go:'祠に近づく'},
 jinja:{n:'神社',t:'杉並木の石畳を抜けると、灯籠の明かりに照らされた社があらわれた。しんと澄んだ気配のなか、懐の札がかすかに震える。',go:'お参りする'} // 神社のマス
};
function openEvent(){ if(!RUN.ev) return; RUN.ev.seen=true; saveRun('event'); drawEvent(); }
function drawEvent(){
 const ev=RUN.ev,bg=ev.from?'win':`evbg ev-${ev.k}`;
 if(!ev.from&&!ev.seen){
  const x=EV_INTRO[ev.k];
  return showScreen(`<div class="wrap ev evin"><div class="pn">${ev.k==='jinja'?'':'<p class="evk">「？」のマス</p>'}<h2>${x.n}</h2><p class="lead tale">${x.t||RND_TALES[ev.tale]}</p></div><div class="btns"><button class="btn" data-go="ev-open">${x.go}</button></div></div>`,bg);
 }
 if(ev.k==='jinja') return drawJinja();
 let body='';
 if(ev.k==='rare'){
  // まず裏向きで見せて、めくったら中身がわかる
  evSel=ev.open?ev.opts[0]:null;
  body=!ev.open?`${rareBackHTML('強い札か、弱い札か。めくるまでわからない。','ev-flip')}<div class="btns"><button class="btn" data-go="ev-flip">札をめくる</button><button class="btn ghost" data-go="ev-leave">触らずに進む</button></div>`
   :`${rareHTML(evSel,RARE_LEAD.event)}<div class="btns"><button class="btn" data-go="ev-take">この札をもらう</button><button class="btn ghost" data-go="ev-leave">もらわずに進む</button></div>`;
 } else if(ev.k==='burn'){
  const rows=RUN.deck.map((id,i)=>({id,i})).sort((x,y)=>C[x.id].p-C[y.id].p||x.i-y.i);
  body=`<div class="pn"><h2>お焚き上げ</h2><p class="lead">デッキの札を1枚、お焚き上げして手放せる。デッキの枚数が減り、ほしい札を引きやすくなる。</p></div><ul class="dl">${rows.map(({id,i})=>{const d=C[id],on=evSel===String(i);return `<li>${cardHTML(def(id),RUN.pins.includes(i)?'pin':'',true)}<div class="dt"><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p>${d.fx?`<p>${fxText(d.fx)}</p>`:''}</div><button class="btn pinb${on?'':' ghost'}" data-burn="${i}" aria-pressed="${on}">${on?'選択中':'選ぶ'}</button></li>`;}).join('')}</ul><div class="btns mapbar"><button class="btn" data-go="burn-ok" ${evSel!=null?'':'disabled'}>この札を手放す</button><button class="btn ghost" data-go="ev-leave">手放さずに進む</button></div>`;
 } else if(ev.k==='prank'){
  // ev.open＝いたずらされたあと（デッキの中身はもう変わっている）
  const show=id=>`${zoomCardHTML(def(id))}<div class="pn"><h3>${C[id].n}</h3><div class="sx look">${infoHTML(def(id),true)}</div></div>`;
  body=!ev.open?`<div class="rare plain"><div class="pn"><h2>座敷童子のいたずら</h2><p class="lead">座敷童子が「${C[RUN.deck[ev.at]].n}」を指さして笑っている。いたずらさせると、この札が別の札に変わる。何になるかは、変わるまでわからない。${RUN.pins.includes(ev.at)?'固定も外れる。':''}</p></div>${show(RUN.deck[ev.at])}</div><div class="btns"><button class="btn" data-go="prank-ok">いたずらさせる</button><button class="btn ghost" data-go="ev-leave">断って進む</button></div>`
   :isRnd(ev.to)?`${rareHTML(ev.to,RARE_LEAD.prank)}<div class="btns"><button class="btn" data-go="ev-next">進む</button></div>`
   :`<div class="rare plain"><div class="pn"><h2>札が変わった！</h2><p class="lead">座敷童子は笑いながら消えた。手もとには「${C[ev.to].n}」が残っている。</p></div>${show(ev.to)}</div><div class="btns"><button class="btn" data-go="ev-next">進む</button></div>`;
 } else if(ev.k==='tea'){
  body=`<div class="pn"><h2>茶屋でひと休み</h2><p class="lead">温かいお茶をごちそうになった。</p><p class="hint">次の戦いから、ライフが1多い状態で始まる。戦いに勝っても、ライフが減らないかぎり続く。1つでも減ったら、そこで終わり。</p></div><div class="btns"><button class="btn" data-go="tea-ok">お茶を飲んで進む</button></div>`;
 } else {
  // 呪文が通ると、opts に札が入る（spell.js の readSpell）
  evSel=ev.opts?ev.opts[0]:null;
  body=evSel?`${rareHTML(evSel,RARE_LEAD.shrine)}<div class="btns"><button class="btn" data-go="ev-take">この札をもらう</button><button class="btn ghost" data-go="ev-leave">もらわずに進む</button></div>`
   :`<div class="pn"><h2>${ev.from?'呪文の祠':'古い祠'}</h2><p class="lead">${ev.from?`${ev.from==='boss'?'ヌシ':'強敵'}の面が割れると、光る祠があらわれた。`:''}ひらがな${SPELL_LEN}文字の呪文を唱えると、その呪文に封じられた変わり札が手に入る。</p>${spellForm('chant',evMsg)}</div><div class="btns"><button class="btn ghost" data-go="ev-leave">唱えずに進む</button></div>`;
 }
 showScreen(`<div class="wrap ev"><p class="evk">${ev.from?NODE[ev.from].n+'に勝利':'「？」のマス'}</p>${body}</div>`,bg);
}
function flipCard(){ if(RUN.ev&&RUN.ev.k==='rare'){ RUN.ev.open=true; saveRun('event'); flipWith(drawEvent); if(isJack(RUN.ev.opts[0])) jackpot(550); } }
function chant(){
 const v=($('#spell')||{}).value||'',r=readSpell(v);
 // 同じ札は、1回の旅で1枚まで（強い札1枚の使い回しより、いろいろ集めた人が得をするように）
 const have=r.id&&RUN.found.includes(r.id);
 evMsg=have?`この「${C[r.id].n}」は、もうこの旅で手に入れている。別の呪文を唱えよう`:r.err||'';
 if(r.id&&!have){ RUN.ev.opts=[r.id]; saveRun('event'); return drawEvent(); }
 drawEvent();
 const inp=$('#spell'); if(inp) inp.value=v;
}
// 座敷童子のいたずら：札を入れかえて、何になったかを見せる（神社で固定していた札なら、固定は外れる）
function prank(){
 const ev=RUN.ev;
 if(!ev||ev.k!=='prank'||ev.open) return;
 RUN.deck[ev.at]=ev.to; addFound(ev.to); RUN.pins=RUN.pins.filter(x=>x!==ev.at); ev.open=true;
 saveRun('event'); drawEvent();
 if(isJack(ev.to)) jackpot();
}
// いたずらのあと。変わり札になっていたら、マップのうえに呪文を見せる
function prankDone(){ const id=RUN.ev.to; eventDone(); showSpell(id); }
function drinkTea(){ RUN.warm=true; eventDone(); }
function burnCard(i){
 RUN.deck.splice(i,1);
 RUN.pins=RUN.pins.filter(x=>x!==i).map(x=>x>i?x-1:x);
}
function eventDone(){ const from=RUN.ev.from; RUN.ev=null; evSel=null; evMsg=''; if(from) afterChant(); else showMap(); }
// エリートとボスに勝って、ごほうびを選んだあとの祠
function startChant(){
 RUN.ev={k:'shrine',from:RUN.kind,opts:null};
 evSel=null; evMsg='';
 saveRun('event');
 drawEvent();
}
