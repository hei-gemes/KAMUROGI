// 対戦の進行：手番、札を出す、憑依、攻撃とブロック、効果
'use strict';

/* ---------- 入力待ち ---------- */
function ask(mode,data){ return new Promise(res=>{ UI.mode=mode; UI.data=data||{}; UI.res=res; UI.sel=null; UI.info=null; UI.peek=false; UI.confirm=null; render(); }); }
function answer(v){ const r=UI.res; UI.mode='wait'; UI.data=null; UI.res=null; UI.sel=null; UI.info=null; UI.peek=false; UI.confirm=null; render(); if(r) r(v); }
// 確認ダイアログ（設定でオフなら、すぐ実行）
function confirmThen(title,sub,fn,ok){ if(!SETTINGS.confirm) return fn(); UI.confirm={title,sub,fn,ok}; render(); }
// verb＝詳細シートの決定ボタンに出す言葉 skip＝選ばずに終わってもよい（文字なら、そのボタンに出す言葉。返すのは undefined）
async function pick(sk,cs,prompt,verb,skip){
 if(sk==='p'){ const u=await ask('target',{cs:cs.map(c=>c.u),prompt,verb,skip}); return cs.find(c=>c.u===u); }
 await beat(500);
 return cs.slice().sort((a,b)=>val(b)-val(a))[0];
}

// 捨て札（idの並び）から1枚選ぶ。返すのは何番目か
async function pickDisc(sk,ids,prompt){
 if(sk==='p') return ask('disc',{ids:ids.slice(),prompt,at:null});
 await beat(500);
 return ids.reduce((b,id,i)=>val(def(id),sk)>val(def(ids[b]),sk)?i:b,0);
}

// 自分の手札から、代償として捨てる1枚を選ぶ。返すのは何番目か（相手は、いちばん価値の低い札を捨てる）
async function pickSac(sk,prompt){
 const h=G[sk].hand;
 if(sk==='p') return ask('disc',{ids:h.map(c=>c.id),prompt,at:null,sac:true});
 await beat(500);
 return h.reduce((b,c,i)=>val(c,sk)<val(h[b],sk)?i:b,0);
}

// 発動演出：墨と筆文字（word）と説明（sub）を出し、札（u）を光らせる
// kind: kw=キーワード fx=札の効果 bug=憑依
// from＝憑依で奪う前の札の写し（grabPend）。奪った札が飛んでくる
// to＝キーワードの相手になる札（奇襲で指名した札、祟りで倒す札）
async function burst(word,sub,u,kind,from,to){
 if(!G) return;
 // 短くしすぎると、奪った札が飛んでくる動き（js/fx.js の flySteal）が途中で切れる
 const ms=950*Math.max(.8,paceOf());
 G.burst={word,sub,kind:kind||'kw',t:Date.now(),ms};
 if(u) G.flash={u,t:Date.now()};
 render();
 if(kind==='bug') flySteal(u,from);
 else kwFx(word,u,to);
 await wait(ms);
 if(G){ G.burst=null; render(); }
}

/* ---------- 対戦の進行 ---------- */
async function battleLoop(){
 try{
  while(!G.over){ await turn(G.turn); if(G.over) break; G.turn=opp(G.turn); }
 }catch(err){ console.error(err); say('エラーが起きました：'+err.message); render(); return; }
 await finishBattle();
}
async function turn(sk){
 let again=true;
 while(again&&!G.over){
  again=false;
  G.by=sk; // 今行動している側。憑依・ブロック・討死では、手番でない側にもなる
  const s=G[sk];
  say(sk==='p'?'あなたの手番':`${G.e.name}の手番`,true);
  render();
  if((!s.hand.length||s.field.length>=FIELD_MAX)&&s.field.every(atkStop)){ say(`${nm(sk)}は何もできない…`); G.over=true; G.loser=sk; return; }
  const a=sk==='p'?await ask('act'):await aiAct();
  if(a.t==='play'){
   const stolen=await doPlay(sk,a.u);
   if(stolen&&!G.over){ again=true; say(`奪われたので、${nm(sk)}はもう1回手番`); render(); await beat(900); }
  } else await doAttack(sk,a.u);
  await charmAfter();
  // 追加の召喚（サルタヒコ）で出した札が奪われていたら、そのぶんの手番
  if(!again&&!G.over&&s.more){ s.more--; again=true; say(`追加の札が奪われたので、${nm(sk)}はもう1回手番`); render(); await beat(900); }
 }
}
// お守りが効いたときの演出（u＝光らせる札）
async function charmFx(id,u){ const x=CHARMS.find(x=>x.id===id); say(`お守り「${x.n}」の力！`); await burst(x.n,x.d,u,'fx'); }
// お守りの力で、side の捨て札の at 番目を自分（あなた）の場に出す。召喚の効果は出ない
async function charmRaise(id,side,at){
 await charmFx(id);
 const c=mk(G[side].disc.splice(at,1)[0],side); c.t=Date.now(); G.p.field.push(c);
 say(`「${CHARMS.find(x=>x.id===id).n}」：捨て札から「${C[c.id].n}」を場に出した`);
 render(); await land(c,riseUp,480,700*paceOf());
}
// 自分の捨て札からランダムに出すお守り。捨て札がないか、場がいっぱいなら、使わずにとっておく
async function charmRevive(sk,id){ if(!G.over&&G.p.disc.length&&G.p.field.length<FIELD_MAX&&charmOnce(sk,id)) await charmRaise(id,'p',rnd(G.p.disc.length)); }
// 手番の行動が終わったときに効くお守り
async function charmAfter(){
 if(!G.over&&G.e.disc.length&&G.p.field.length<FIELD_MAX&&charmOnce('p','yomi')){
  const d=C[G.e.disc[0]];
  if(d.p<=YOMI_MAX) await charmRaise('yomi','e',0);
  else say(`「黄泉の手形」：「${d.n}」はパワー${YOMI_MAX}より大きいので、出せなかった`);
 }
 if(G.p.life===1) await charmRevive('p','sanzu');
}
// 札が場に出る動き（move）を見せて、ms 待つ。エピックの札なら、着いた瞬間（at）に雷が落ちるので、見せ終わるまで待つ
// 雷は札の場所を測るので、札が動きだす前に呼ぶ
async function land(c,move,at,ms){ const th=thunder(c,at); move(c.u); await wait(Math.max(ms,th||0)); }
async function doPlay(sk,u){
 const s=G[sk],ok=opp(sk),o=G[ok];
 const i=s.hand.findIndex(c=>c.u===u);
 const c=s.hand.splice(i,1)[0];
 refill(s);
 G.pend={c,by:sk};
 say(`${nm(sk)}が「${C[c.id].n}」を出した`);
 render();
 await beat(sk==='e'?900:650);
 let stolen=false;
 // 魔除けの鈴：あなたがこの戦いで最初に出す札は、憑依されない
 const ward=charmOnce(sk,'suzu');
 if(ward&&o.bugs>0) say(`魔除けの鈴が鳴り、${nm(ok)}は憑依できない`);
 if(!ward&&o.bugs>0&&o.field.length<FIELD_MAX) stolen=ok==='p'?await ask('steal',{c}):aiSteal(c);
 const from=stolen?grabPend():null;
 G.pend=null;
 c.t=Date.now();
 if(stolen){
  G.by=ok;
  o.bugs--; o.field.push(c);
  say(`${nm(ok)}が憑依！「${C[c.id].n}」を奪った`);
  const show=burst('憑依',`${nm(ok)}が「${C[c.id].n}」を奪った`,c.u,'bug',from),th=thunder(c,720);
  if(th) await wait(th);
  await show;
  if(o.hand.length&&charmOnce(sk,'noroi')){ await charmFx('noroi'); discard('呪い返しの札',ok,1); render(); await beat(700); }
  await charmRevive(sk,'yomigaeri');
  await onPlay(ok,c);
  G.by=sk;
 } else {
  s.field.push(c);
  render(); await land(c,slam,240,350);
  await onPlay(sk,c);
 }
 return stolen;
}
// 札を捨て札に置く。相手から奪った札なら、もとの持ち主の「奪われた札」にも記録する
function toDisc(sk,c){ G[sk].disc.push(c.id); if(c.o&&c.o!==sk) G[c.o].gone.push(c.id); }
// sk が手札をランダムに n 枚捨てる（by＝効果を出した札の名前）
function discard(by,sk,n){
 const s=G[sk],out=[];
 for(let k=0;k<n&&s.hand.length;k++){ const at=rnd(s.hand.length),b=grabHand(sk,s.hand[at],k),d=s.hand.splice(at,1)[0]; burnHand(b,k); toDisc(sk,d); out.push(C[d.id].n); }
 refill(s);
 say(out.length?`「${by}」：${nm(sk)}は「${out.join('」「')}」を捨てた`:`「${by}」：捨てる手札がない`);
}
// 代償：自分の手札から count 枚を選んで捨てる（n＝札の名前）
async function discardPick(sk,n,count){
 const s=G[sk],out=[];
 for(let k=0;k<count&&s.hand.length;k++){
  const i=await pickSac(sk,`「${n}」の代償：捨てる札を選ぼう${count>1?`（${k+1}枚目）`:''}`);
  const b=grabHand(sk,s.hand[i],k),d=s.hand.splice(i,1)[0]; burnHand(b,0); toDisc(sk,d); out.push(C[d.id].n);
 }
 refill(s);
 say(out.length?`「${n}」：${nm(sk)}は「${out.join('」「')}」を捨てた`:`「${n}」：捨てる手札がない`);
}
// 効果の sac（召喚の効果以外の札につけた代償）。奪った側が出したことになるので、代償も奪った側が払う
async function paySac(sk,c,count){
 const n=C[c.id].n;
 await burst(n,`代償：自分の手札${count}枚を選んで捨てる`,c.u,'fx');
 await discardPick(sk,n,count);
 render(); await beat(700);
}
// 場の札のうち、今のパワーが一番高い（dir=1）・低い（dir=-1）札。同じパワーなら全部返す
function extreme(field,dir){
 const best=Math.max(...field.map(x=>pw(x)*dir));
 return field.filter(x=>pw(x)*dir===best);
}
// 回復したあとの文。from＝回復する前のライフ。上限（5）なら増えない
const healSay=(n,sk,from)=>G[sk].life>from?`「${n}」：${nm(sk)}のライフ+${G[sk].life-from}`:`「${n}」：${nm(sk)}のライフは最大なので、増えない`;
async function onPlay(sk,c){
 const f=C[c.id].fx;
 if(f&&f.sac) await paySac(sk,c,f.sac);
 if(!f||f.t[0]!=='P') return;
 const s=G[sk],ok=opp(sk),o=G[ok],n=C[c.id].n;
 await burst(n,fxText(f),c.u,'fx');
 let after=null; // 最後に画面を描いたあとの演出
 if(f.t==='P_DMG'){ say(`「${n}」：${nm(ok)}のライフ-${f.n}`); await shoot(spotOf(c.u),ok); hurt(ok,f.n); }
 else if(f.t==='P_HEAL'){ const from=s.life; s.life=Math.max(from,Math.min(5,from+f.n)); if(s.life>from) after=()=>lifeGain(sk,from); say(healSay(n,sk,from)); }
 else if(f.t==='P_EVEN'){
  const up=Math.min(5,o.life)-s.life;
  if(up>0){ const from=s.life; s.life+=up; after=()=>lifeGain(sk,from); say(`「${n}」：${nm(sk)}のライフ+${up}`); }
  else say(`「${n}」：ライフが相手より少なくないので、何も起きない`);
 }
 else if(f.t==='P_DIS'){
  discard(n,ok,f.n);
 }
 else if(f.t==='P_SWAP'){
  const a=s.life,b=o.life,up=a<b?s:o,down=a<b?ok:sk;
  if(a===b) say(`「${n}」：ライフが同じなので、何も起きない`);
  else { await swapLives(); up.life=Math.max(a,b); after=()=>lifeGain(opp(down),Math.min(a,b)); hurt(down,Math.abs(a-b)); say(`「${n}」：ライフを入れ替えた（${nm(sk)} ${s.life}・${nm(ok)} ${o.life}）`); }
 }
 else if(f.t==='P_SNATCH'){
  const out=[],got=[];
  for(let k=0;k<f.n&&o.hand.length;k++){ const at=rnd(o.hand.length),b=grabHand(ok,o.hand[at],k),d=o.hand.splice(at,1)[0]; got.push([b,d.u]); s.hand.push(d); out.push(C[d.id].n); }
  refill(o); after=()=>got.forEach(([b,x],k)=>flyHand(b,sk,x,k*90));
  say(out.length?`「${n}」：${nm(ok)}の手札から「${out.join('」「')}」を奪った`:`「${n}」：奪う手札がない`);
 }
 else if(f.t==='P_FEW'){
  const cs=aimable(o.field);
  if(s.field.length<o.field.length&&cs.length){ render(); const t=await pick(sk,cs,`「${n}」：破壊する相手の札を選ぼう`,'この札を破壊する'); await strike(c.u,[t.u]); await kill([t],c); }
  else say(s.field.length<o.field.length?`「${n}」：対象の札がない`:`「${n}」：自分の場の札が相手より少なくないので、何も起きない`);
 }
 else if(f.t==='P_SELF'){ say(`「${n}」：${nm(sk)}のライフ-${f.n}`); hurt(sk,f.n); }
 else if(f.t==='P_DROP'){
  discard(n,sk,f.n);
 }
 else if(f.t==='P_SAC'){
  await discardPick(sk,n,f.n);
 }
 else if(f.t==='P_SEAL'){
  const cs=aimable(o.field);
  if(cs.length){
   render();
   // 相手（AI）は、キーワードの多い札をねらう
   const most=Math.max(...cs.map(x=>kwOf(x).length));
   const t=await pick(sk,sk==='p'?cs:cs.filter(x=>kwOf(x).length===most),`「${n}」：キーワードを奪う相手の札を選ぼう`,'この札から奪う');
   await pullKw(t,c.u);
   c.seal=t.u;
   say(`「${n}」：「${C[t.id].n}」のキーワードを奪った`);
  }
  else say(`「${n}」：対象の札がない`);
 }
 else if(f.t==='P_BLESS'){
  const cs=s.field.filter(x=>x!==c);
  if(cs.length){
   render();
   const t=await pick(sk,sk==='p'?cs:[aiBless(cs,sk)],`「${n}」：守る自分の札を選ぼう`,'この札を守る');
   c.bless=t.u; after=()=>echo(t.u);
   say(`「${n}」：「${C[t.id].n}」に、幻影と回生を与えた`);
  }
  else say(`「${n}」：守る札がない`);
 }
 else if(f.t==='P_EAT'){
  // 捨て札に置くだけで「破壊」ではないので、回生で復活せず、討死の効果も出ない
  const cs=s.field.filter(x=>x!==c);
  if(cs.length){
   render();
   // 相手（AI）は、いちばん価値の低い札を喰らう
   const low=cs.reduce((b,x)=>val(x,sk)<val(b,sk)?x:b);
   const t=await pick(sk,sk==='p'?cs:[low],`「${n}」：喰らう自分の札を選ぼう`,'この札を喰らう');
   const up=pw(t),at=grabCard(t.u);
   s.field.splice(s.field.indexOf(t),1); s.disc.push(t.id);
   if(t.o&&t.o!==sk) G[t.o].gone.push(t.id);
   c.add=(c.add||0)+up; after=()=>eatCard(at,c.u);
   say(`「${n}」：「${C[t.id].n}」を喰らって、パワー+${up}`);
  }
  else say(`「${n}」：喰らう札がない`);
 }
 else if(f.t==='P_RECALL_ALL'){
  const ids=s.disc.splice(0);
  const got=ids.map(id=>mk(id,sk)); s.hand.push(...got);
  after=()=>got.forEach((x,k)=>callBack(x,sk,c.u,k*70));
  say(ids.length?`「${n}」：捨て札${ids.length}枚をすべて手札に戻した`:`「${n}」：捨て札がまだない`);
 }
 else if(f.t==='P_EXTRA'){
  if(s.field.length===1&&s.hand.length){
   render();
   const t=await pick(sk,sk==='p'?s.hand.slice():[aiExtra()],`「${n}」：追加で出す札を手札から選ぼう`,'この札を出す',true);
   // 追加で出した札も、相手は憑依できる。奪われたら、出した側はあとでもう1回手番になる
   if(t){ if(await doPlay(sk,t.u)) s.more=(s.more||0)+1; return; }
  }
  else say(s.hand.length?`「${n}」：場にほかの札があるので、何も起きない`:`「${n}」：手札がない`);
 }
 else if(f.t==='P_RECALL'){
  if(s.disc.length){ const id=s.disc.splice(rnd(s.disc.length),1)[0]; const nc=mk(id,sk); s.hand.push(nc); after=()=>callBack(nc,sk,c.u); say(`「${n}」：捨て札から「${C[id].n}」を手札に戻した`); }
  else say(`「${n}」：捨て札がまだない`);
 }
 else if(f.t==='P_KILL_GE'||f.t==='P_KILL_LE'||f.t==='P_KILL_MAX'){
  const cs=f.t==='P_KILL_MAX'?extreme(aimable(o.field),1):aimable(o.field).filter(x=>f.t==='P_KILL_GE'?pw(x)>=f.n:pw(x)<=f.n);
  if(cs.length){ render(); const t=f.t==='P_KILL_MAX'&&cs.length===1?cs[0]:await pick(sk,cs,`「${n}」：破壊する相手の札を選ぼう`,'この札を破壊する'); await strike(c.u,[t.u]); await kill([t],c); }
  else say(`「${n}」：対象の札がない`);
 }
 else if(f.t==='P_STEAL_LE'||f.t==='P_STEAL_MIN'){
  const cs=f.t==='P_STEAL_MIN'?extreme(aimable(o.field),-1).filter(x=>pw(x)<=f.n):aimable(o.field).filter(x=>pw(x)<=f.n);
  if(cs.length&&s.field.length<FIELD_MAX){ render(); const t=f.t==='P_STEAL_MIN'&&cs.length===1?cs[0]:await pick(sk,cs,`「${n}」：奪う相手の札を選ぼう`,'この札を奪う'); const from=grabCard(t.u); after=()=>threadSteal(t.u,from); o.field.splice(o.field.indexOf(t),1); t.t=Date.now(); s.field.push(t); say(`「${n}」：「${C[t.id].n}」を奪った`); }
  else say(`「${n}」：奪える札がない`);
 }
 else if(f.t==='P_SWEEP_LE'){
  const cs=o.field.filter(x=>pw(x)<=f.n);
  say(`「${n}」：パワー${f.n}以下の札を一掃！`);
  await strike(c.u,cs.map(x=>x.u),true);
  await kill(cs,c);
 }
 else if(f.t==='P_SWEEP_GE'){
  const cs=o.field.filter(x=>pw(x)>=f.n);
  say(cs.length?`「${n}」：パワー${f.n}以上の札を一掃！`:`「${n}」：対象の札がない`);
  await strike(c.u,cs.map(x=>x.u),true);
  await kill(cs,c);
 }
 else if(f.t==='P_REVIVE'||f.t==='P_ROB'){
  // 捨て札から選んで場に出す。出した札の召喚の効果も発動する
  const own=f.t==='P_REVIVE',from=own?s:o;
  if(!from.disc.length) say(`「${n}」：捨て札がまだない`);
  else if(s.field.length>=FIELD_MAX) say(`「${n}」：場がいっぱいで出せない`);
  else {
   const i=await pickDisc(sk,from.disc,`「${n}」：${own?'自分':'相手'}の捨て札から、場に出す札を選ぼう`);
   const nc=mk(from.disc.splice(i,1)[0],from.key);
   nc.t=Date.now(); s.field.push(nc);
   say(`「${n}」：${own?'':'相手の'}捨て札から「${C[nc.id].n}」を場に出した`);
   render(); await land(nc,riseUp,480,700*paceOf());
   return onPlay(sk,nc);
  }
 }
 render(); if(after) after(); await beat(700);
}
// 相手の札 t を、sk の場に奪う（召喚の効果は出ない）
async function takeCard(sk,t,n){
 const from=grabCard(t.u),f=G[opp(sk)].field;
 unmask(t);
 f.splice(f.indexOf(t),1); t.t=Date.now(); G[sk].field.push(t);
 say(`「${n}」：「${C[t.id].n}」を奪った`);
 render(); threadSteal(t.u,from); await beat(700);
}
// 身代わり（S_GUARD）：破壊される札ごとに、代わりになるかを選ぶ。返すのは、実際に破壊される札の並び
async function guard(list){
 const out=list.slice();
 for(let i=0;i<out.length;i++){
  const c=out[i],sk=ctrlOf(c),g=guardOf(c,out);
  if(!g||has(c,'回生')&&!c.ex||sk!=='p'&&!aiGuard(c,g,sk)) continue;
  const t=await pick(sk,[g],`「${C[c.id].n}」が破壊される！「${C[g.id].n}」が身代わりになる？`,'身代わりになる',true);
  if(!t) continue;
  out[i]=g;
  say(`「${C[g.id].n}」が「${C[c.id].n}」の身代わりになった`);
  await burst('身代わり',`「${C[g.id].n}」が「${C[c.id].n}」をかばった`,g.u,'fx');
 }
 return out;
}
// by＝倒した札（fight では、札ごとに答える関数）。牛鬼の「自分を倒した札を奪う」で使う
async function kill(list,by){
 const dead=[],again=[]; let doll=null,back=null;
 list=await guard(list);
 // 回生：1度だけ、討死してもその場で復活する。討死の効果はこのとき出て、次に討死したときは出ない（core.js の spent）。召喚の効果は出ない。喰らった分のパワーなどは残る
 // 回生をくれる札（アマテラス）が同時に破壊されても復活できるように、まとめて先に判定する
 const safe=new Set(list.filter(c=>has(c,'回生')&&!c.ex));
 for(const c of list){
  const sk=ctrlOf(c); if(!sk) continue;
  // out＝復活するまで、見た目だけ場から消しておく（js/render.js の cls）
  if(safe.has(c)){ dead.push([sk,c,grabCard(c.u),fxOf(c)]); unmask(c); c.ex=c.out=true; again.push(c); continue; }
  if(charmOnce(sk,'ningyo')){ doll=c; continue; }
  const at=grabCard(c.u);
  G[sk].field.splice(G[sk].field.indexOf(c),1);
  // 化けていた札は、化けた姿の討死効果を使ってから、もとの札にもどる
  const f=fxOf(c);
  unmask(c);
  if(charmOnce(sk,'hangon')){ back=mk(c.id,c.o); G[sk].hand.push(back); } else toDisc(sk,c);
  dead.push([sk,c,at,f]);
 }
 for(const [sk] of dead) for(const o of G[sk].field){ const f=!o.out&&fxOf(o); if(f&&f.t==='S_AVENGE') o.add=(o.add||0)+f.n; }
 if(doll) await charmFx('ningyo',doll.u);
 if(dead.length){ say(dead.map(([,c])=>`「${C[c.id].n}」`).join('')+'が破壊された'); render(); dead.forEach(([,c,at])=>{ crumble(at); if(c.out) soulOut(c.u,at); }); await beat(900); }
 else render();
 for(const c of again){ delete c.out; say(`「${C[c.id].n}」は回生で復活した`); await burst('回生',`「${C[c.id].n}」は1度だけ復活する`,c.u); }
 if(back) { await charmFx('hangon'); say(`「反魂香」：「${C[back.id].n}」が手札に戻った`); render(); }
 const by0=G.by;
 // 討死の効果の合図。回生で復活した札は、場に残ったまま効果を出すので、その札を光らせる。返すのは、効果が飛び出す場所
 const last=async(c,f,at)=>{ const on=again.includes(c)&&ctrlOf(c); say(`「${C[c.id].n}」${on?'が場に残って':'の'}討死効果！`); if(on) echo(c.u); await burst(C[c.id].n,fxText(f),on?c.u:null,'fx'); return on&&spotOf(c.u)||at; };
 for(const [sk,c,at,f] of dead){
  if(G.over) return;
  G.by=sk;
  if(f&&f.t==='D_KILL'&&aimable(G[opp(sk)].field).length){
   const src=await last(c,f,at);
   const t=await pick(sk,aimable(G[opp(sk)].field),'討死効果：破壊する相手の札を選ぼう','この札を破壊する');
   await strike(src,[t.u]);
   await kill([t]);
  }
  if(f&&(f.t==='D_STEAL'||f.t==='D_NULL')){
   const steal=f.t==='D_STEAL',o=G[opp(sk)],max=steal?2:f.n;
   for(let i=0;i<max;i++){
    const cs=aimable(o.field).filter(x=>steal?pw(x)<=f.n:!x.nul&&(C[x.id].k.length||C[x.id].fx));
    if(!cs.length||steal&&G[sk].field.length>=FIELD_MAX) break;
    if(!i) await last(c,f);
    const t=await pick(sk,cs,`討死効果：${steal?'奪う':'無効にする'}相手の札を選ぼう（${i+1}枚目）`,steal?'この札を奪う':'この札を無効にする',i>0);
    if(!t) break;
    if(steal) await takeCard(sk,t,C[c.id].n);
    else { sealTag(t.u); t.nul=true; say(`「${C[c.id].n}」：「${C[t.id].n}」のキーワードと効果を無効にした`); render(); await beat(700); }
   }
  }
  if(f&&f.t==='D_TAKE'){
   // 倒した札も場を離れていたら（相打ちなど）、何も起きない
   const t=typeof by==='function'?by(c):by;
   if(t&&ctrlOf(t)===opp(sk)&&G[sk].field.length<FIELD_MAX){
    await last(c,f);
    await takeCard(sk,t,C[c.id].n);
   }
  }
  if(f&&f.t==='D_DMG'){
   const src=await last(c,f,at); say(`「${C[c.id].n}」：${nm(opp(sk))}のライフ-${f.n}`);
   await shoot(src,opp(sk)); hurt(opp(sk),f.n);
   render(); await beat(700);
  }
  if(f&&f.t==='D_HEAL'){
   await last(c,f);
   const s=G[sk],from=s.life; s.life=Math.max(from,Math.min(5,from+f.n));
   say(healSay(C[c.id].n,sk,from));
   render(); if(s.life>from) lifeGain(sk,from); await beat(700);
  }
  if(f&&f.t==='D_DIS'){
   await last(c,f);
   discard(C[c.id].n,opp(sk),f.n);
   render(); await beat(700);
  }
 }
 G.by=by0;
 if(!G.over&&G.e.field.length&&dead.some(([sk])=>sk==='p')&&charmOnce('p','kasha')){
  await charmFx('kasha');
  const low=extreme(G.e.field,-1),t=low[rnd(low.length)];
  await strike(null,[t.u]); await kill([t]);
 }
}
async function doAttack(sk,u){
 const a=G[sk].field.find(c=>c.u===u);
 if(!a||atkStop(a)) return;
 await attack(sk,a);
 // 化けた札は、攻撃が終わるともとの姿にもどる
 if(a.real){ unmask(a); render(); }
}
async function attack(sk,a){
 const s=G[sk],ok=opp(sk),o=G[ok];
 for(let n=1;n<=2;n++){
  G.atk=a.u;
  say(`${nm(sk)}の「${C[a.id].n}」（パワー${pw(a)}）が攻撃！`);
  render(); await beat(700);
  let f=fxOf(a);
  if(f&&f.t==='A_COPY'&&aimable(o.field).length){
   const n=C[a.id].n,best=sk==='p'?null:aiCopy(a);
   const t=sk==='p'||best?await pick(sk,sk==='p'?aimable(o.field):[best],`「${n}」：化ける相手の札を選ぶか、そのまま攻撃しよう`,'この札に化ける','化けずに攻撃する'):null;
   if(t){
    mask(a,t.id);
    say(`「${n}」が「${C[a.id].n}」に化けた！`);
    await burst('化ける',`「${n}」が「${C[a.id].n}」と同じ力になった（パワー${pw(a)}）`,a.u,'fx');
    f=fxOf(a); // 化けた姿の攻撃効果も使える
   }
  }
  if(f&&f.t==='A_DMG'){ say(`「${C[a.id].n}」の攻撃効果：${nm(ok)}のライフ-${f.n}`); await burst(C[a.id].n,fxText(f),a.u,'fx'); await shoot(spotOf(a.u),ok); hurt(ok,f.n); render(); await beat(500); if(G.over) break; }
  if(f&&f.t==='A_DIS'){ await burst(C[a.id].n,fxText(f),a.u,'fx'); discard(C[a.id].n,ok,f.n); render(); await beat(700); }
  if(f&&(f.t==='A_SWEEP_LE'||f.t==='A_KILL_RND')){
   const cs=f.t==='A_KILL_RND'?shuffle(o.field.slice()).slice(0,1):o.field.filter(x=>pw(x)<=f.n);
   if(cs.length){
    await burst(C[a.id].n,fxText({...f,sac:0}),a.u,'fx');
    await strike(a.u,cs.map(x=>x.u),f.t==='A_SWEEP_LE');
    await kill(cs,a);
    // 倒した札の討死効果で、攻撃役がいなくなったり、勝負がついたりすることがある
    if(G.over||!s.field.includes(a)) break;
   }
  }
  let b=null,hunted=false;
  if(has(a,'奇襲')&&o.field.length){
   if(sk==='p'){ // free＝幻影などで、指名しなければ誰にもブロックされない（直接攻撃になる）
    const free=!blockersOf(a).length;
    const v=await ask('hunt',{cs:o.field.map(c=>c.u),free,sneak:has(a,'幻影'),prompt:free?'奇襲：戦う相手を選ぶか、幻影で直接攻撃しよう':'奇襲：戦う相手を選べる'}); b=v?o.field.find(c=>c.u===v):null; }
   else b=aiHunt(a,n);
   if(b){ hunted=true; say(`奇襲！「${C[b.id].n}」を指名した`); await burst('奇襲',`「${C[b.id].n}」を指名して戦わせる`,a.u,'kw',null,b.u); }
  }
  if(!b){
   const el=blockersOf(a);
   if(!el.length&&o.field.length&&has(a,'幻影')) await burst('幻影','幻影を持たない札はブロックできない',a.u);
   if(el.length){
    if(ok==='p'){ const v=await ask('block',{cs:el.map(c=>c.u),prompt:`「${C[a.id].n}」（パワー${pw(a)}）の攻撃！ブロックする札を選ぶ？`}); b=v?el.find(c=>c.u===v):null; }
    else b=aiBlock(a,el);
   }
  }
  G.by=ok;
  if(!b){ say(`${nm(ok)}はブロックしない。ライフ-1`); render(); await hitStop(a.u,$(`#${ok}bar .dots`),{p:pw(a),red:n===2}); hurt(ok,1); render(); await beat(800); }
  else {
   say(hunted?`「${C[b.id].n}」（パワー${pw(b)}）と戦う！`:`「${C[b.id].n}」（パワー${pw(b)}）がブロック！`); render(); await beat(700); G.by=sk;
   if(f&&f.t==='A_BLOCKED_DIS'){ await burst(C[a.id].n,fxText(f),a.u,'fx'); discard(C[a.id].n,ok,f.n); render(); await beat(700); }
   await fight(a,b,n===2);
  }
  G.by=sk; G.atk=null; render();
  if(G.over) break;
  // 1回目の戦いで仲間が倒れてパワーが下がり、塗壁に止められることもある
  if(n===1&&s.field.includes(a)&&has(a,'修羅')&&!atkStop(a)){
   G.atk=a.u;
   await burst('修羅','まだ場にいるので、もう一度攻撃できる',a.u);
   const again=sk==='p'?await ask('frenzy',{prompt:`「${C[a.id].n}」は修羅。もう一度攻撃できる`}):aiFrenzy(a);
   G.atk=null;
   if(!again) break;
  } else break;
 }
 G.atk=null;
}
// red＝修羅の2回目の攻撃
async function fight(a,b,red){
 const pa=pw(a),pb=pw(b),{aD,bD,d}=clash(a,b),rev=pa!==pb&&revCard();
 const list=[];
 if(aD) list.push(a);
 if(bD) list.push(b);
 const poisonA=has(a,'祟り')&&d<0,poisonB=has(b,'祟り')&&d>0;
 say(`パワー${pa} 対 ${pb}${poisonA||poisonB?'（祟り！）':''}`);
 render(); await beat(700);
 if(rev) await burst('逆転',`「${C[rev.id].n}」の力で、パワーの低い方が勝つ`,rev.u,'fx');
 if(poisonA) await burst('祟り',`「${C[a.id].n}」は戦った相手を必ず破壊する`,a.u,'kw',null,b.u);
 if(poisonB) await burst('祟り',`「${C[b.id].n}」は戦った相手を必ず破壊する`,b.u,'kw',null,a.u);
 await hitStop(a.u,fieldEl(b.u),{p:pa,red});
 await kill(list,c=>c===a?b:a);
}
// 決着のしかた。負けた側のライフがなくなったのか、何もできなくなったのか
const endWhy=g=>{ const s=g.loser==='p'?g.p:g.e; return s.life<=0?`${s.name}のライフが0になった`:`${s.name}は、出せる札も攻撃できる札もなくなった`; };
// 決着したときの場と記録を写しておく（報酬の画面と敗北の画面から見返せるように）
function keepLast(){ lastG=JSON.parse(JSON.stringify({...G,pend:null,atk:null,hit:null,burst:null,flash:null})); }
async function finishBattle(){
 const win=G.loser==='e';
 UI.mode='none'; UI.data=null;
 G.res=win?'win':'lose';
 G.by=null;
 say(`決着：${endWhy(G)}`,true);
 say(win?`${G.e.name}に勝った！`:`${G.e.name}に負けた…`);
 if(win&&RUN.yako){ RUN.yako.n++; queueYako(); }
 // 人魂の瓢箪：残した憑依を、1回分だけ次の戦いへ引き継ぐ
 RUN.carry=win&&charmOn('hyotan')&&G.p.bugs>0;
 if(RUN.carry) say('お守り「人魂の瓢箪」：残した憑依を、次の戦いに1回だけ引き継ぐ');
 render();
 if(win){ const m=$('#mid'); spark('win',{x:m.offsetWidth/2,y:m.offsetTop+m.offsetHeight/2,w:200,h:60}); }
 // 結果はすぐセーブする（勝敗の演出中に閉じても、戦いをやり直せないように）
 // ボスに勝ったら次の階へ（最後の階なら踏破。変わり札をもらってから、結果の画面へ）。エリートか1・2階のボスに勝ったら、お守りを選べる
 let opts=null;
 keepLast();
 if(win){
  RUN.warm=!!G.p.warm; // 茶屋のぬくもりは、ライフが減っていなければ次の戦いにも続く
  if(RUN.kind==='boss'){
   if(RUN.yako){ RUN.yako.s++; newFloor(); }
   else if(RUN.floor>=FLOORS-1) RUN.cleared=true;
   else { RUN.floor++; newFloor(); }
  }
  if(RUN.kind==='elite'||RUN.kind==='boss'&&!RUN.cleared) RUN.charmOpts=rollCharms(!!RUN.yako&&RUN.kind==='boss');
  rewardOpts=opts=RUN.yako?yakoReward():makeReward(RUN.kind); saveRun('reward');
 }
 else clearRun();
 await wait(1800);
 if(win) showReward(opts);
 else showEnd(false);
}
