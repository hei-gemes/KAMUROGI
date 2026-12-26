// 共通の道具：ゲームの状態、パワー計算、ログなど
'use strict';

const $=s=>document.querySelector(s);
const rnd=n=>Math.floor(Math.random()*n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
// BID＝戦いの番号。戦いを途中でやめたら番号を進め、止まっている進行（待ち時間）を二度と再開させない
let BID=0;
// マップやデッキを開いているあいだは、相手の手番や演出も先へ進めない（閉じたら続きから動く）
const wait=ms=>{ const b=BID; return new Promise(r=>{
 const go=()=>{ if(b!==BID) return; if(UI.menu) setTimeout(go,window.__fast?0:80); else r(); };
 setTimeout(go,window.__fast?0:ms);
}); };
const opp=k=>k==='p'?'e':'p';
// 場のほかの札からもらえるキーワード（S_SUN＝強靭、S_MOON＝隠密、S_LEAD＝狩猟と猛毒。S_LEAD はパワー n 以下の札だけ）
const GRANT={S_SUN:['強靭'],S_MOON:['隠密'],S_LEAD:['狩猟','猛毒']};
// 相手の場にいる、「常時」の効果を止めている札（一つ目小僧）。この札どうしは打ち消し合わない
function standStop(c){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>!o.nul&&C[o.id].fx&&C[o.id].fx.t==='S_NOSTAND'):undefined; }
// 札が今使える効果。無効にされた札（nul＝茨木童子の戦死）と、止められている「常時」は undefined
function fxOf(c){
 const f=C[c.id].fx;
 if(!f||c.nul) return undefined;
 return f.t[0]==='S'&&f.t!=='S_NOSTAND'&&standStop(c)?undefined:f;
}
// c にキーワードを使わせない相手の札（大嶽丸）
function kwStop(c){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>{ const f=fxOf(o); return f&&f.t==='S_NOKW'&&pw(c)<=f.n; }):undefined; }
// c を封じている相手の札（seal＝封じた札の番号）。封じた側が場を離れたり、どちらかが奪われて同じ側になったりしたら、自然に解ける
function sealer(c){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>o.seal===c.u&&!o.nul):undefined; }
// 札が今もっているキーワード（もとのキーワード＋場の札からもらった分）
function kwOf(c){
 const k=C[c.id].k,sk=ctrlOf(c);
 if(c.nul) return [];
 if(!sk) return k;
 // スサノオ（P_SEAL）に封じられているあいだや、大嶽丸（S_NOKW）に止められているあいだは、もらった分もふくめてキーワードをすべて失う
 if(sealer(c)||kwStop(c)) return [];
 // 封じている札があれば、そのもとのキーワードを得る
 const held=c.seal&&G[opp(sk)].field.find(o=>o.u===c.seal&&!o.nul);
 const add=held?C[held.id].k.filter(x=>!k.includes(x)):[];
 for(const o of G[sk].field){
  const f=o!==c&&fxOf(o),g=f&&GRANT[f.t];
  if(!g||f.t==='S_LEAD'&&pw(c)>f.n) continue;
  for(const x of g) if(!k.includes(x)&&!add.includes(x)) add.push(x);
 }
 return add.length?k.concat(add):k;
}
const has=(c,k)=>kwOf(c).includes(k);

let RUN=null,G=null,uid=0,rewardOpts=[],rewardSel=null,relicSel=null,starterSel=null;
// mode=入力待ちの種類 sel=選んだ札 info=詳細表示中の札 confirm=確認ダイアログ menu=右上のアイコンで開く画面（マップ・デッキ・メニュー） peek=憑依の判断中に盤面を見る
// look=戦い以外の画面で、札のくわしい説明を出している札の種類 learn=手に入れたばかりの呪文を見せている札
const UI={mode:'none',data:null,res:null,sel:null,info:null,confirm:null,menu:null,peek:false,look:null,zoom:null,learn:null};
// o=もともとの持ち主（'p' か 'e'） ex=消耗 nul=キーワードと効果を無効にされた（場を離れるまで続く）
const mk=(id,o)=>({u:++uid,id,o,ex:false,t:0});

// 設定（このブラウザにだけ保存）
// confirm=決定の前に確認を出す fx=演出（光の粒や動き）を出す
const SETTINGS={confirm:true,fx:true};
try{ Object.assign(SETTINGS,JSON.parse(localStorage.getItem('kamurogi-settings')||'{}')); }catch(e){}
function saveSettings(){ try{ localStorage.setItem('kamurogi-settings',JSON.stringify(SETTINGS)); }catch(e){} }

function ctrlOf(c){ if(!G) return null; return G.p.field.includes(c)?'p':G.e.field.includes(c)?'e':null; }
// 塗壁（S_NOATK_LE）が相手の場にいるあいだ、パワーの低い札は攻撃できない。止めている札を返す
function atkStop(c){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>{ const f=fxOf(o); return f&&f.t==='S_NOATK_LE'&&pw(c)<=f.n; }):undefined; }
// add＝酒呑童子が喰らった札のパワー。場を離れるとなくなる
function pw(c){
 const sk=ctrlOf(c),fx=sk&&fxOf(c); let v=C[c.id].p+(c.add||0);
 if(sk){
  if(fx&&fx.t==='S_MYTURN'&&G.turn===sk) v+=fx.n;
  if(fx&&fx.t==='S_OPTURN'&&G.turn!==sk) v+=fx.n;
  if(fx&&fx.t==='S_FOES') v+=fx.n*G[opp(sk)].field.length;
  if(fx&&fx.t==='S_GRAVE') v+=fx.n*G[sk].disc.length;
  for(const o of G[sk].field){ const f=o!==c&&fxOf(o); if(f&&(f.t==='S_ALLY'||f.t==='S_SUN')) v+=f.n; }
  if(sk==='p'&&RUN&&RUN.relic==='kozuchi') v+=1;
 }
 return Math.max(1,v);
}
const nm=k=>k==='p'?'あなた':G.e.name;
function say(t){ G.msg=t; G.log.push(t); if(G.log.length>80) G.log.shift(); }
function refill(s){ while(s.hand.length<5&&s.deck.length) s.hand.push(mk(s.deck.pop(),s.key)); }
// hit＝ライフが減った記録（from→to）。描き直したときに、割れる演出を1回だけ出す（js/fx.js の lifeBreak）
function hurt(sk,n){ const from=G[sk].life; G[sk].life=Math.max(0,from-n); G.hit={sk,t:Date.now(),from,to:G[sk].life}; if(G[sk].life<=0&&!G.over){ G.over=true; G.loser=sk; } }
