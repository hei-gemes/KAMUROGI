// 相手（AI）の考え方：札の価値の見積もり、憑依・攻撃・ブロックの判断
'use strict';

/* ---------- 相手（AI）の考え方 ---------- */
function fxVal(f,sk){
 if(!sk) return 2;
 const o=G[opp(sk)],s=G[sk];
 const aim=aimable(o.field); // 相手の場の札のうち、効果で選べる札
 const best=cs=>cs.length?Math.max(...cs.map(x=>val(x))):0;
 switch(f.t){
  case 'P_DMG': return 3+(o.life<=f.n?30:0);
  case 'P_HEAL': return s.life<=1?3:1.5;
  case 'P_EVEN': return Math.max(0,Math.min(5,o.life)-s.life)*2;
  case 'P_DIS': return o.hand.length?1.5:0;
  case 'P_SEAL': return Math.max(0,...aim.map(x=>kwOf(x).length))*2;
  case 'P_FEW': return aim.length&&s.field.length+1<o.field.length?2+best(aim)*0.8:0;
  case 'P_BLESS': return s.field.some(x=>C[x.id].fx!==f)?3:0;
  case 'P_SWAP': return Math.max(-4,(o.life-s.life)*2.5);
  case 'P_SNATCH': return o.hand.length?4*f.n:0;
  case 'P_SELF': return s.life<=f.n?-30:-3;
  case 'P_DROP': return s.hand.length?-1.5:0;
  case 'P_SAC': return s.hand.length?-0.5*f.n:0;
  case 'P_RECALL': return s.disc.length?2:0;
  case 'P_RECALL_ALL': return Math.min(7,s.disc.length)*0.8;
  case 'P_EXTRA': return s.hand.length&&!s.field.some(x=>C[x.id].fx!==f)?3.5:0;
  case 'P_KILL_GE': { const cs=aim.filter(x=>pw(x)>=f.n); return cs.length?2+best(cs)*0.8:0; }
  case 'P_KILL_LE': { const cs=aim.filter(x=>pw(x)<=f.n); return cs.length?1+best(cs)*0.8:0; }
  case 'P_STEAL_LE': { const cs=aim.filter(x=>pw(x)<=f.n); return cs.length?best(cs)*1.4:0; }
  case 'P_KILL_MAX': return aim.length?2+best(extreme(aim,1))*0.8:0;
  case 'P_STEAL_MIN': return aim.length?best(extreme(aim,-1).filter(x=>pw(x)<=f.n))*1.4:0;
  case 'P_EAT': { const cs=s.field.filter(x=>C[x.id].fx!==f); return cs.length?Math.max(...cs.map(x=>pw(x)*0.5-val(x)*0.6)):0; }
  case 'P_SWEEP_LE': return o.field.filter(x=>pw(x)<=f.n).reduce((t,x)=>t+val(x)*0.8,0);
  case 'P_SWEEP_GE': return o.field.filter(x=>pw(x)>=f.n).reduce((t,x)=>t+val(x)*0.8,0);
  case 'P_REVIVE': return discBest(s.disc);
  case 'P_ROB': return discBest(o.disc);
  case 'A_DMG': return 3;
  case 'A_DIS': return 2;
  case 'A_BLOCKED_DIS': return 1;
  case 'A_SWEEP_LE': return 2;
  case 'A_KILL_RND': return 5;
  case 'A_COPY': return 1+Math.max(0,best(aim)-5)*0.5;
  case 'D_DIS': return 1;
  case 'D_HEAL': return s.life<=1?3:1.5;
  case 'D_DMG': return 2+(o.life<=f.n?3:0);
  case 'D_KILL': return 2.5;
  case 'D_STEAL': return 1+Math.min(2,aim.filter(x=>pw(x)<=f.n).length)*1.5;
  case 'D_NULL': return 2;
  case 'D_TAKE': return 3;
  case 'S_NOATK_LE': return 1+o.field.filter(x=>pw(x)<=f.n).length*1.5;
  case 'S_NOKW': return 1.5+o.field.filter(x=>pw(x)<=f.n).reduce((t,x)=>t+C[x.id].k.length,0)*1.5;
  case 'S_BAN': return 1;
  case 'S_WARD': return 1.5;
  case 'S_NOSTAND': return 1+o.field.filter(x=>C[x.id].fx&&C[x.id].fx.t[0]==='S').length*2;
  case 'S_LEAD': return 1+s.field.filter(x=>pw(x)<=f.n&&C[x.id].fx!==f).length*2.5;
  case 'S_LAST': return s.life===1?f.n+2:s.life===2?2:1;
  case 'S_REV': { const m=x=>x.length?x.reduce((t,y)=>t+pw(y),0)/x.length:4; return Math.max(-3,Math.min(5,1+m(o.field)-m(s.field))); }
  case 'S_GUARD': return 1+Math.min(2,s.field.length)*0.8;
  case 'S_AVENGE': return 1+Math.min(3,s.field.length)*0.6;
  case 'S_FOES': return f.n*o.field.length;
  case 'S_GRAVE': return f.n*s.disc.length;
  case 'S_MYTURN': return 2;
  case 'S_OPTURN': return 1.5;
  case 'S_ALLY': return f.n*(1+s.field.length);
  case 'S_SUN': return 2+(f.n+1)*s.field.length;
  case 'S_MOON': return 1+s.field.length;
 }
 return 1;
}
// 捨て札から出せる、いちばん強い札の価値（効果の中身までは見ない）
const discBest=ids=>ids.length?Math.max(...ids.map(id=>val(def(id))))*0.8:0;
function val(c,sk){
 const d=C[c.id];
 let v=d.p+(c.add||0);
 if(c.nul) return v;
 for(const k of d.k) v+=({修羅:2,奇襲:1.5,祟り:d.p<=4?3:2,幻影:2,回生:c.ex?0:1.5})[k];
 if(d.fx&&!spent(c,d.fx)) v+=fxVal(d.fx,sk)-(d.fx.sac&&sk?0.5*d.fx.sac:0);
 // 相手に使わせないキーワードを、相手の場の札がいくつ持っているか
 if(d.fx&&d.fx.ban&&sk) v+=G[opp(sk)].field.filter(x=>C[x.id].k.includes(d.fx.ban)).length*1.5;
 if(c.bless&&ctrlOf(c)&&G[ctrlOf(c)].field.some(x=>x.u===c.bless)) v+=3;
 return v;
}
function aiSteal(c){
 const e=G.e,f=C[c.id].fx;
 const harm=f&&f.t[0]==='P'?fxVal(f,'p'):0;
 const score=val(c,'e')+harm*0.7;
 const late=G.p.deck.length+G.p.hand.length<=4;
 const th=(e.bugs>=2?9:10.5)-(late?2:0)+Math.random()*1.4-0.7;
 return score>=th;
}
// aD・bD＝場からいなくなるか aH・bH＝破壊されるか（回生で復活するときもふくむ）
function outcome(a,b){
 let {aD,bD}=clash(a,b);
 const aH=aD,bH=bD;
 if(aD&&has(a,'回生')&&!a.ex) aD=false;
 if(bD&&has(b,'回生')&&!b.ex) bD=false;
 return {aD,bD,aH,bH};
}
// AI の判断用。牛鬼を倒すと、生き残っても奪われるので、相打ちと同じに見る
function aiOutcome(a,b){
 const r=outcome(a,b),take=c=>{ const f=fxOf(c); return f&&f.t==='D_TAKE'; };
 if(r.bH&&!r.aD&&take(b)) r.aD=true;
 else if(r.aH&&!r.bD&&take(a)) r.bD=true;
 return r;
}
// 身代わりになるか：回生で復活できるか、守る札のほうが価値が高いとき
const aiGuard=(c,g,sk)=>has(g,'回生')&&!g.ex||val(c,sk)>val(g,sk);
// クシナダが守る札：いちばん価値の高い札。もう幻影を持っている札は、あとまわし
const aiBless=(cs,sk)=>{ const w=x=>val(x,sk)-(has(x,'幻影')?5:0); return cs.reduce((b,x)=>w(x)>w(b)?x:b); };
// 化ける相手（攻撃の点数がいちばん高くなる札）。化けないほうがよければ null
function aiCopy(a){
 let best=null,bs=atkScore(a,true);
 for(const t of aimable(G[opp(ctrlOf(a))].field)){
  mask(a,t.id);
  const s=atkScore(a,true);
  unmask(a);
  if(s>bs){ bs=s; best=t; }
 }
 return best;
}
// plain＝化けることを考えない
function atkScore(a,plain){
 if(!plain&&!a.real&&(fxOf(a)||{}).t==='A_COPY'){
  const t=aiCopy(a);
  if(t){ mask(a,t.id); const s=atkScore(a,true); unmask(a); return s; }
 }
 const sk=ctrlOf(a),o=G[opp(sk)],f=fxOf(a);
 let s=0;
 if(f&&f.t==='A_DMG') s+=4+(o.life<=f.n?60:0);
 if(f&&f.t==='A_DIS'&&o.hand.length) s+=1;
 if(f&&f.t==='A_BLOCKED_DIS'&&o.hand.length&&o.field.length) s+=1;
 if(f&&f.t==='A_SWEEP_LE') s+=o.field.filter(b=>pw(b)<=f.n).length*2;
 if(f&&f.t==='A_KILL_RND'&&o.field.length) s+=o.field.reduce((t,b)=>t+val(b),0)/o.field.length*0.6;
 const el=blockersOf(a);
 // 誰にもブロックされず、ライフを削りきれるなら、奇襲で指名するより直接攻撃
 if(!el.length&&o.life<=1) return s+67;
 if(has(a,'奇襲')){
  const good=o.field.filter(b=>{const r=aiOutcome(a,b);return r.bD&&!r.aD;});
  if(good.length) return s+6+Math.max(...good.map(b=>val(b)))*0.5;
 }
 if(!el.length) return s+7;
 let worst=99;
 for(const b of el){
  const r=aiOutcome(a,b);
  const v=r.aD&&!r.bD?-3:r.aD&&r.bD?1+(val(b)-val(a))*0.3:!r.aD&&r.bD?5:2;
  worst=Math.min(worst,v);
 }
 return s+worst+(has(a,'修羅')?0.5:0);
}
// n＝何回目の攻撃か（修羅は2回）
function aiHunt(a,n){
 const o=G.p,free=!blockersOf(a).length;
 // 幻影などで誰にもブロックされないとき：この手番で削りきれるなら、指名せずに直接攻撃
 if(free&&o.life<=(n===1&&has(a,'修羅')?2:1)) return null;
 const good=o.field.filter(b=>{const r=aiOutcome(a,b);return r.bD&&!r.aD;});
 if(good.length) return good.sort((x,y)=>val(y)-val(x))[0];
 if(free) return null; // 相打ちをねらうより、直接攻撃
 const trade=o.field.filter(b=>{const r=aiOutcome(a,b);return r.bD&&val(b)>val(a);});
 return trade.length?trade[0]:null;
}
function aiBlock(a,el){
 const e=G.e;
 let best=null,bs=e.life<=1?-100:e.life===2?-3:-1.5;
 for(const b of el){
  const r=aiOutcome(a,b);
  let v;
  if(!r.bD&&r.aD) v=10;
  else if(!r.bD&&!r.aD) v=3;
  else if(r.bD&&r.aD) v=1+(val(a)-val(b))*0.4+(e.life<=2?1.5:0);
  else v=e.life<=1?20-val(b):-4-val(b)*0.3;
  if(v>bs){ bs=v; best=b; }
 }
 return best;
}
function aiFrenzy(a){ return atkScore(a)>0; }
// 札を出す点数。相手に憑依が残っているあいだは、強すぎる札を出しおしみする
function playScore(c){
 const v=val(c,'e');
 return v*0.55+1.5-(G.p.bugs>0&&G.p.field.length<FIELD_MAX?Math.max(0,v-7)*0.7:0);
}
// サルタヒコの効果で、追加で出す札
const aiExtra=()=>G.e.hand.reduce((b,c)=>playScore(c)>playScore(b)?c:b);
async function aiAct(){
 await beat(800);
 const e=G.e,opts=[];
 if(e.field.length<FIELD_MAX) for(const c of e.hand){
  opts.push({t:'play',u:c.u,sc:playScore(c)+(e.field.length?0:3)});
 }
 for(const a of e.field) if(!atkStop(a)) opts.push({t:'atk',u:a.u,sc:atkScore(a)});
 for(const o of opts) o.sc+=Math.random()*0.8;
 opts.sort((x,y)=>y.sc-x.sc);
 return opts[0];
}
