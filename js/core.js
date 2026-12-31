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
// 場のほかの札からもらえるキーワード（S_SUN＝回生、S_MOON＝幻影、S_LEAD＝奇襲と祟り。S_LEAD はパワー n 以下の札だけ）
const GRANT={S_SUN:['回生'],S_MOON:['幻影'],S_LEAD:['奇襲','祟り']};
// 相手の場にいる、「常時」の効果を止めている札（一つ目小僧）。この札どうしは打ち消し合わない
function standStop(c){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>!o.nul&&C[o.id].fx&&C[o.id].fx.t==='S_NOSTAND'):undefined; }
// 回生で復活した札（ex）の、討死の効果。復活のときに使ったので、もう出ない
const spent=(c,f)=>!!c.ex&&!!f&&f.t[0]==='D';
// 札が今使える効果。無効にされた札（nul＝茨木童子の討死）と、止められている「常時」は undefined
function fxOf(c){
 const f=C[c.id].fx;
 if(!f||c.nul||spent(c,f)) return undefined;
 return f.t[0]==='S'&&f.t!=='S_NOSTAND'&&standStop(c)?undefined:f;
}
// c にキーワードを使わせない相手の札（大嶽丸）
function kwStop(c){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>{ const f=fxOf(o); return f&&f.t==='S_NOKW'&&pw(c)<=f.n; }):undefined; }
// c を封じている相手の札（seal＝封じた札の番号）。封じた側が場を離れたり、どちらかが奪われて同じ側になったりしたら、自然に解ける
function sealer(c){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>o.seal===c.u&&!o.nul):undefined; }
// c を守っている自分の場の札（bless＝守る札の番号。クシナダ）。どちらかが場を離れたり、奪われて別の側になったりしたら、自然に解ける
const BLESS=['幻影','回生'];
function blesser(c){ const sk=ctrlOf(c); return sk?G[sk].field.find(o=>o.bless===c.u&&!o.nul):undefined; }
// c にキーワード k を使わせない相手の札（アマテラス・タケミカヅチ）
function banStop(c,k){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>{ const f=fxOf(o); return f&&f.ban===k; }):undefined; }
// 相手の札の効果で選べる札だけを残す（S_WARD の札は選ばれない。憑依・奇襲と、「すべて」「ランダム」の効果はふせげない）
const aimable=cs=>cs.filter(c=>(fxOf(c)||{}).t!=='S_WARD');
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
 const own=fxOf(c);
 if(own&&own.t==='S_LAST'&&G[sk].life===1&&!k.includes('修羅')&&!add.includes('修羅')) add.push('修羅');
 for(const o of G[sk].field){
  const f=o!==c&&fxOf(o),g=f&&GRANT[f.t];
  if(!g||f.t==='S_LEAD'&&pw(c)>f.n) continue;
  for(const x of g) if(!k.includes(x)&&!add.includes(x)) add.push(x);
 }
 if(blesser(c)) for(const x of BLESS) if(!k.includes(x)&&!add.includes(x)) add.push(x);
 return k.concat(add).filter(x=>!banStop(c,x));
}
const has=(c,k)=>kwOf(c).includes(k);

// lastG＝最後の戦いの、決着したときの状態の写し。報酬の画面と敗北の画面から、場と記録を見返すのに使う（run.js の openReview）
let RUN=null,G=null,lastG=null,uid=0,rewardOpts=[],rewardSel=null,charmSel=null,charmDrop=null,starterSel=null;
// 持っているお守り（RUN.charms に id が並ぶ）。お守りを使えるのは、あなた（'p'）だけ
// 持てるお守りの数。RUN.slot＝神社で枠を1つ増やした。無限夜行（RUN.yako）でも1つ増える
const charmMax=()=>CHARM_MAX+(RUN&&RUN.slot?1:0)+(RUN&&RUN.yako?1:0);
// 固定できる札の枚数
const pinMax=()=>PIN_MAX+(charmOn('enmusubi')?1:0);
const charmOn=id=>!!RUN&&(RUN.charms||[]).includes(id);
// お守りの絵（img/charm/<id>.webp）。まだ絵がないものは、仮の漢字
const charmPic=id=>{ const g=CHARMS.find(x=>x.id===id).g; return g?`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#2a1a4a" stroke="#ffd45e" stroke-width="5"/><text x="50" y="69" font-size="54" text-anchor="middle" font-family="serif" fill="#ffe9b0">${g}</text></svg>`)}`:`img/charm/${id}.webp`; };
const charmIcon=id=>`<img class="chi" src="${charmPic(id)}" alt="" draggable="false">`;
const myCharms=()=>CHARMS.filter(x=>charmOn(x.id));
// 戦いで1回だけ効くお守り。sk の側がまだ使えるなら、使ったことにして true を返す
function charmOnce(sk,id){ if(sk!=='p'||!charmOn(id)||G.used&&G.used[id]) return false; G.used={...G.used,[id]:true}; return true; }
// mode=入力待ちの種類 sel=選んだ札 info=詳細表示中の札 confirm=確認ダイアログ menu=右上のアイコンで開く画面（マップ・デッキ・メニュー） peek=憑依の判断中に盤面を見る
// look=戦い以外の画面で、札のくわしい説明を出している札の種類 learn=手に入れたばかりの呪文を見せている札
const UI={mode:'none',data:null,res:null,sel:null,info:null,confirm:null,menu:null,peek:false,look:null,zoom:null,learn:null};
// o=もともとの持ち主（'p' か 'e'） ex=回生を使った（もう復活できず、討死の効果も出ない） nul=キーワードと効果を無効にされた（場を離れるまで続く）
const mk=(id,o)=>({u:++uid,id,o,ex:false,t:0});

// 設定（このブラウザにだけ保存）
// confirm=決定の前に確認を出す fx=演出（光の粒や動き）を出す pace=相手の行動の速さ（PACE のどれか）
const SETTINGS={confirm:true,fx:true,pace:'normal'};
try{ Object.assign(SETTINGS,JSON.parse(localStorage.getItem('kamurogi-settings')||'{}')); }catch(e){}
function saveSettings(){ try{ localStorage.setItem('kamurogi-settings',JSON.stringify(SETTINGS)); }catch(e){} }

// 相手の行動の速さ。k＝「〇〇が〇〇した」を見せておく長さの倍率
const PACE={slow:{n:'ゆっくり',k:1.8},normal:{n:'ふつう',k:1},fast:{n:'はやい',k:.65}};
// 相手（G.by＝今行動している側）の行動のあいだだけ、長さを変える。自分の行動は、いつも同じ速さ
const paceOf=()=>G&&G.by==='e'?(PACE[SETTINGS.pace]||PACE.normal).k:1;
const beat=ms=>wait(ms*paceOf());

function ctrlOf(c){ if(!G) return null; return G.p.field.includes(c)?'p':G.e.field.includes(c)?'e':null; }
// 塗壁（S_NOATK_LE）が相手の場にいるあいだ、パワーの低い札は攻撃できない。止めている札を返す
function atkStop(c){ const sk=ctrlOf(c); return sk?G[opp(sk)].field.find(o=>{ const f=fxOf(o); return f&&f.t==='S_NOATK_LE'&&pw(c)<=f.n; }):undefined; }
// add＝酒呑童子が喰らった札のパワーや、仲間が破壊されて（S_AVENGE）増えた分。場を離れるとなくなる
function pw(c){
 const sk=ctrlOf(c),fx=sk&&fxOf(c); let v=C[c.id].p+(c.add||0);
 if(sk){
  v+=G[sk].up||0; // 百鬼の提灯と、無限夜行の奥の敵
  if(fx&&fx.t==='S_MYTURN'&&G.turn===sk) v+=fx.n;
  if(fx&&fx.t==='S_OPTURN'&&G.turn!==sk) v+=fx.n;
  if(fx&&fx.t==='S_LAST'&&G[sk].life===1) v+=fx.n;
  if(fx&&fx.t==='S_FOES') v+=fx.n*G[opp(sk)].field.length;
  if(fx&&fx.t==='S_GRAVE') v+=fx.n*G[sk].disc.length;
  for(const o of G[sk].field){ const f=o!==c&&fxOf(o); if(f&&(f.t==='S_ALLY'||f.t==='S_SUN')) v+=f.n; }
 }
 return Math.max(1,v);
}
// 戦いで負けるのはどちらか（祟りもふくむ。回生はふくまない）。S_REV の札が場にあると、パワーの低い方が勝つ
const revCard=()=>[...G.p.field,...G.e.field].find(o=>{ const f=fxOf(o); return f&&f.t==='S_REV'; });
function clash(a,b){
 const d=(pw(a)-pw(b))*(revCard()?-1:1);
 return {aD:d<=0||has(b,'祟り'),bD:d>=0||has(a,'祟り'),d};
}
// 化ける（A_COPY）：手番のあいだだけ、札の中身を相手の札と同じにする。real＝もとの札の id
function mask(c,id){ if(!c.real) c.real=c.id; c.id=id; }
function unmask(c){ if(c.real){ c.id=c.real; delete c.real; } }
// 場の札 c の身代わりになれる札（out＝いっしょに破壊される札は、なれない）
function guardOf(c,out){ const sk=ctrlOf(c); return sk&&G[sk].field.find(x=>{ const f=x!==c&&!out.includes(x)&&fxOf(x); return f&&f.t==='S_GUARD'; }); }
// 指名されていないとき、攻撃役 a をブロックできる札（幻影は、幻影を持つ札だけ）
const blockersOf=a=>G[opp(ctrlOf(a))].field.filter(x=>!has(a,'幻影')||has(x,'幻影'));
const nm=k=>k==='p'?'あなた':G.e.name;
// 記録（G.log）の1行：t＝文 by＝だれの行動か（記録の色） h＝ここから新しい区切り（手番のはじまり・決着）
function say(t,h){ G.msg=t; G.log.push({t,by:G.by,h:!!h}); if(G.log.length>300) G.log.shift(); }
function refill(s){ while(s.hand.length<5&&s.deck.length) s.hand.push(mk(s.deck.pop(),s.key)); }
// hit＝ライフが減った記録（from→to）。描き直したときに、割れる演出を1回だけ出す（js/fx.js の lifeBreak）
function hurt(sk,n){ if(n>0&&G[sk].warm){ G[sk].warm=false; say('茶屋のぬくもりが消えた'); } const from=G[sk].life; G[sk].life=Math.max(0,from-n); G.hit={sk,t:Date.now(),from,to:G[sk].life}; if(G[sk].life<=0&&!G.over){ G.over=true; G.loser=sk; } }
