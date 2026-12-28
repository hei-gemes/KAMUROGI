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
function genMap(floor){
 const R=MAP_ROWS,W=MAP_COLS,edges=[],cells=new Set();
 const crosses=(r,a,b)=>edges.some(([er,x,y])=>er===r&&(x-a)*(y-b)<0);
 let first=-1;
 for(let p=0;p<MAP_PATHS;p++){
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
 // マスの種類を決める。1マス目はザコ戦。エリートは決まった段から、2連続にはしない
 const parents=i=>nodes.filter(n=>n.nx.includes(i));
 const eliteOk=(n,i)=>n.r+1>=ELITE_FROM[floor]&&!parents(i).some(p=>p.t==='elite');
 nodes.forEach((n,i)=>{
  if(n.t==='boss'||n.r===0) return;
  n.t=wpick({...NODE_W,elite:eliteOk(n,i)?NODE_W.elite:0});
 });
 // エリートが1つもなければ、1つ置く
 if(!nodes.some(n=>n.t==='elite')){
  const cs=nodes.map((n,i)=>i).filter(i=>nodes[i].t!=='boss'&&nodes[i].r>0&&eliteOk(nodes[i],i)&&!nodes[i].nx.some(j=>nodes[j].t==='elite'));
  if(cs.length) nodes[pickOf(cs)].t='elite';
 }
 return {boss:ENC.boss[floor],nodes};
}
function newFloor(){ RUN.map=genMap(RUN.floor); RUN.pos=null; RUN.path=[]; }
// 今進めるマスの番号
function reachable(){
 const ns=RUN.map.nodes;
 return RUN.pos==null?ns.map((n,i)=>i).filter(i=>ns[i].r===0):ns[RUN.pos].nx;
}

/* ---------- マップ画面 ---------- */
const ROW_H=66;
// 背景の絵（img/bg-map.webp）の見せ場：上は山と鳥居、下は里。マスで隠れないように、上下をあけておく（px）
const MAP_TOP=96,MAP_BOTTOM=44;
// マスの絵（img/map/<種類>.webp、今いるマスはカラス crow）
const nodeIcon=k=>`<img src="img/map/${k}.webp" alt="" draggable="false">`;
// 通った道につける、カラスの足跡。from から to（横は%、縦はpx）へ、左右の足を交互に置く
// 向きと間隔は、マップの幅が390pxのときの長さで決める（幅が少し違っても見た目はほぼ同じ）
function crowSteps(x1,y1,x2,y2){
 const dx=(x2-x1)*3.9,dy=y2-y1,len=Math.hypot(dx,dy),a=17,b=len-26; // 両はしは、マスの絵のぶんあける
 const n=Math.max(2,Math.round((b-a)/14)+1),deg=Math.atan2(dx,-dy)*180/Math.PI;
 return Array.from({length:n},(_,i)=>{
  const t=(a+(b-a)*i/(n-1))/len;
  return `<i class="ft" style="left:${(x1+(x2-x1)*t).toFixed(2)}%;top:${(y1+dy*t).toFixed(1)}px;transform:rotate(${deg.toFixed(1)}deg) translateX(${i%2?5:-5}px)"></i>`;
 }).join('');
}
// view＝見るだけ（右上のアイコンから開いたとき。マスは選べない）
function mapHTML(view){
 const ns=RUN.map.nodes,H=MAP_TOP+(MAP_ROWS+1)*ROW_H+MAP_BOTTOM,reach=reachable();
 // 少しだけ左右にずらして、手書きの地図っぽくする
 const X=(n,i)=>n.t==='boss'?50:(n.c+0.5)*100/MAP_COLS+((i*37)%7-3)*1.1;
 const Y=n=>H-MAP_BOTTOM-ROW_H/2-n.r*ROW_H;
 const walked=(a,b)=>{const k=RUN.path.indexOf(a);return k>=0&&RUN.path[k+1]===b;};
 let steps='';
 const lines=ns.flatMap((n,i)=>n.nx.map(j=>{
  const p=[X(n,i),Y(n),X(ns[j],j),Y(ns[j])];
  if(walked(i,j)){ steps+=crowSteps(...p); return ''; }
  return `<line x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}" class="${RUN.pos===i?'nx':''}" vector-effect="non-scaling-stroke"/>`;
 })).join('');
 const btns=ns.map((n,i)=>{
  const st=RUN.path.includes(i)?(i===RUN.pos?'cur':'done'):reach.includes(i)?'reach':'';
  const lab=`${n.t==='boss'?'ボス：'+FOES[RUN.map.boss].name:NODE[n.t].n}${st==='reach'?'（進める）':st==='cur'?'（今いるところ）':''}`;
  return `<button class="mn ${n.t} ${st}${!view&&mapSel===i?' on':''}" style="left:${X(n,i)}%;top:${Y(n)}px" ${st==='reach'&&!view?`data-node="${i}"`:'tabindex="-1"'} aria-label="${lab}">${nodeIcon(st==='cur'?'crow':n.t)}</button>`;
 }).join('');
 return `<div class="map${view?' view':''}" style="height:${H}px"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${steps}${btns}</div>`;
}
const legendHTML=()=>`<ul class="legend">${[...Object.keys(NODE).map(k=>[k,NODE[k].n]),['crow','今ここ']].map(([k,n])=>`<li><span class="mn ${k}">${nodeIcon(k)}</span>${n}</li>`).join('')}</ul>`;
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
 preloadEvents();
 const boss=FOES[RUN.map.boss];
 const strip=RUN.deck.map((id,i)=>cardHTML(def(id),RUN.pins.includes(i)?'pin':'',true)).join('');
 const n=mapSel!=null?RUN.map.nodes[mapSel]:null;
 const bar=n?`<div><b>${n.t==='boss'?`ボス：${boss.name}`:NODE[n.t].n}</b><p>${n.t==='boss'?boss.desc+'。':''}${NODE[n.t].d}</p></div><button class="btn" data-go="enter">このマスへ進む</button>`
  :`<p>白くふちどられたマスから、次に進む先を選ぼう</p>`;
 showScreen(`<div class="wrap"><h2>${RUN.floor+1}階<small>／${FLOORS}階</small></h2><p class="lead">下から上へ進み、いちばん上のボスを倒すと次の階へ。この階のボス：${boss.name}</p>
${legendHTML()}
${mapHTML()}
<div class="mine"><span>デッキ ${RUN.deck.length}枚</span><span>固定 ${RUN.pins.length}/${PIN_MAX}</span>${myCharms().map(x=>`<span class="chl">${charmIcon(x.id)}<span>お守り：${x.n}（${x.d}）</span></span>`).join('')}${RUN.warm?'<span>茶屋のぬくもり（ライフが減るまで、ライフ+1）</span>':''}</div><div class="strip">${strip}</div>
<div class="btns"><button class="btn ghost" data-go="edit">デッキ編成</button></div><p class="note">戦いでは、デッキから${deckSize()}枚を使います。固定した札は必ず入り、残りはランダムです。</p>
<div class="mapbar">${bar}</div></div>`);
 // 進めるマスが見えるところまでスクロール
 scrollToHere(scr);
}
function selectNode(i){
 if(!reachable().includes(i)) return;
 mapSel=mapSel===i?null:i;
 const y=scr.scrollTop; showMap(); scr.scrollTop=y;
}

/* ---------- マスに入る ---------- */
// ザコ戦の敵：1階の1マス目は ENC.first、そこからだんだん強くなる
function zakoFoe(n){
 if(RUN.floor===0) return pickOf(n.r===0?ENC.first:n.r<=2?ENC.zako[0]:ENC.zako[1]);
 return pickOf(ENC.zako[Math.min(RUN.floor+1,ENC.zako.length-1)]);
}
function enterNode(i){
 if(!reachable().includes(i)) return;
 const n=RUN.map.nodes[i];
 mapSel=null;
 RUN.pos=i; RUN.path.push(i); RUN.kind=n.t;
 if(n.t==='event') return startEvent();
 RUN.foe=n.t==='boss'?RUN.map.boss:n.t==='elite'?pickOf(ENC.elite[RUN.floor]):zakoFoe(n);
 startBattle();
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
 shrine:{n:'古い祠',t:'森の奥に、苔むした祠がある。閉じた扉のすき間から、淡い光がもれている。',go:'祠に近づく'}
};
// 絵を先に読み込んでおく（入ったときに、絵が遅れて出ないように）
function preloadEvents(){ if(preloadEvents.done) return; preloadEvents.done=Object.keys(EV_INTRO).map(k=>{ const i=new Image(); i.src=`img/bg-ev-${k}.webp`; return i; }); }
function openEvent(){ if(!RUN.ev) return; RUN.ev.seen=true; saveRun('event'); drawEvent(); }
function drawEvent(){
 const ev=RUN.ev,bg=ev.from?'win':`evbg ev-${ev.k}`;
 if(!ev.from&&!ev.seen){
  const x=EV_INTRO[ev.k];
  return showScreen(`<div class="wrap ev evin"><div class="pn"><p class="evk">「？」のマス</p><h2>${x.n}</h2><p class="lead tale">${x.t||RND_TALES[ev.tale]}</p></div><div class="btns"><button class="btn" data-go="ev-open">${x.go}</button></div></div>`,bg);
 }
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
  body=!ev.open?`<div class="rare plain"><div class="pn"><h2>座敷童子のいたずら</h2><p class="lead">座敷童子が「${C[RUN.deck[ev.at]].n}」を指さして笑っている。いたずらさせると、この札が別の札に変わる。何になるかは、変わるまでわからない。</p></div>${show(RUN.deck[ev.at])}</div><div class="btns"><button class="btn" data-go="prank-ok">いたずらさせる</button><button class="btn ghost" data-go="ev-leave">断って進む</button></div>`
   :isRnd(ev.to)?`${rareHTML(ev.to,RARE_LEAD.prank)}<div class="btns"><button class="btn" data-go="ev-next">進む</button></div>`
   :`<div class="rare plain"><div class="pn"><h2>札が変わった！</h2><p class="lead">座敷童子は笑いながら消えた。手もとには「${C[ev.to].n}」が残っている。</p></div>${show(ev.to)}</div><div class="btns"><button class="btn" data-go="ev-next">進む</button></div>`;
 } else if(ev.k==='tea'){
  body=`<div class="pn"><h2>茶屋でひと休み</h2><p class="lead">温かいお茶をごちそうになった。</p><p class="hint">次の戦いから、ライフが1多い状態で始まる。戦いに勝っても、ライフが減らないかぎり続く。1つでも減ったら、そこで終わり。</p></div><div class="btns"><button class="btn" data-go="tea-ok">お茶を飲んで進む</button></div>`;
 } else {
  // 呪文が通ると、opts に札が入る（spell.js の readSpell）
  evSel=ev.opts?ev.opts[0]:null;
  body=evSel?`${rareHTML(evSel,RARE_LEAD.shrine)}<div class="btns"><button class="btn" data-go="ev-take">この札をもらう</button><button class="btn ghost" data-go="ev-leave">もらわずに進む</button></div>`
   :`<div class="pn"><h2>${ev.from?'呪文の祠':'古い祠'}</h2><p class="lead">${ev.from?`${ev.from==='boss'?'ぬし':'強敵'}が消えたあとに、光る祠があらわれた。`:''}ひらがな${SPELL_LEN}文字の呪文を唱えると、その呪文に封じられた変わり札が手に入る。</p>${spellForm('chant',evMsg)}</div><div class="btns"><button class="btn ghost" data-go="ev-leave">唱えずに進む</button></div>`;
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
// 座敷童子のいたずら：札を入れかえて、何になったかを見せる（固定していた札なら、固定は外れる）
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
