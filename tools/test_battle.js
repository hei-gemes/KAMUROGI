// 戦いのテスト：node tools/test_battle.js [対戦の回数]
// 1) キーワードの組み合わせを総当たりして、攻撃の結果が「あそびかた」どおりかを、別に書いた判定とくらべる
// 2) 通常札と変わり札をまぜたデッキで、AIとでたらめな作戦を何度も戦わせ、おかしな状態にならないかを見張る
// 画面と演出は使わず、進行（battle.js）とAI（ai.js）だけを動かす
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const N=+process.argv[2]||4000;
const read=f=>fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8').replace("'use strict';",'');
// 演出の関数は、何もしないものに置きかえる（stage.js・fx.js・fxskill.js にある関数すべて）
const stubs=['stage','fx','fxskill'].flatMap(f=>[...read(f).matchAll(/^(?:async )?function (\w+)/gm)].map(m=>`function ${m[1]}(){}`)).join('\n');
const dummy=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':dummy,apply:()=>dummy,set:()=>true});
const errors=[];
const ctx={localStorage:{getItem:()=>null,setItem(){}},window:{__fast:true},document:{querySelector:()=>dummy},
 setTimeout:f=>{ Promise.resolve().then(f); },console:{log:console.log,error:e=>errors.push(e)}};
const src=[...['data','rnd','core','map'].map(read),stubs,'const grabPend=()=>null,grabCard=()=>null,fieldEl=()=>null;function render(){}',read('yako'),read('yakoplus'),read('run').match(/^const def=.*$/m)[0],read('battle'),read('ai'),
 // 入力待ちは、テストが答える
 'ask=async(mode,data)=>T.ask(mode,data||{});finishBattle=async()=>{};',
 'const T={C,KW,RND,G:()=>G,set:g=>{G=g;},setRUN:r=>{RUN=r;},mk,has,pw,atkStop,refill,attack,doAttack,doPlay,kill,charmAfter,CHARMS,battleLoop,aiHunt,atkScore,rollCard,FIELD_MAX,fxOf,ask:null};T'].join('\n');
const T=vm.runInNewContext(src,ctx);
const {C}=T,K=Object.keys(T.KW),rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)];
const side=(key,life)=>({key,name:key,life,max:life,bugs:0,bmax:0,deck:[],hand:[],field:[],disc:[],gone:[]});
const game=(pl=3,el=3)=>({turn:'p',over:false,loser:null,msg:'',log:[],pend:null,atk:null,p:side('p',pl),e:side('e',el)});
const card=(sk,p,k,fx)=>{ const id=`t${p}.${k.join('')}.${fx?fx.t+(fx.n||''):''}`; C[id]={n:id,g:'試',p,k,fx}; const c=T.mk(id,sk); T.G()[sk].field.push(c); return c; };
const sets=[...Array(32).keys()].map(b=>K.filter((_,i)=>b>>i&1));

/* ---------- 1) キーワードの総当たり ---------- */
// 1回の戦いで、どちらが倒れるか（あそびかたの文章から書いたもの。battle.js の clash は使わない）
function duel(a,b,rev){
 const win=(x,y)=>rev?x.p<y.p:x.p>y.p;
 const hit=(x,y)=>x.p===y.p||win(x,y)||x.k.includes('祟り');
 const die=c=>c.k.includes('回生')&&!c.ex?(c.ex=true,false):true;
 const ha=hit(b,a),hb=hit(a,b);
 return [ha&&die(a),hb&&die(b)];
}
async function keywords(){
 let n=0;
 for(const ka of sets) for(const kb of sets) for(const [pa,pb] of [[3,6],[5,5],[6,3]]) for(const exA of [false,true]) for(const exB of [false,true]) for(const rev of [false,true])
 for(const hunt of [true,false]) for(const block of [true,false]){
  T.set(game(5,5));
  const a=card('p',pa,ka),b=card('e',pb,kb); a.ex=exA; b.ex=exB;
  if(rev) card('p',1,[],{t:'S_REV'});
  // 攻撃側（p）は T.ask、守る側（AI）は差しかえた aiBlock が答える
  const seen=[];
  T.ask=async(m,d)=>{ seen.push([m,d]); return m==='hunt'?(hunt?b.u:null):true; };
  vm.runInContext('aiBlock=(a,el)=>B?el[0]:null',Object.assign(ctx,{B:block}));
  await T.attack('p',a);
  // 期待する結果
  const A={p:pa,k:ka,ex:exA},B={p:pb,k:kb,ex:exB};
  let life=5,ad=false,bd=false;
  const can=!ka.includes('幻影')||kb.includes('幻影');
  for(let i=0;i<(ka.includes('修羅')?2:1)&&!ad;i++){
   const fight=!bd&&(ka.includes('奇襲')&&hunt||can&&block);
   if(!fight) life--;
   else [ad,bd]=duel(A,B,rev);
  }
  const g=T.G(),msg=JSON.stringify({ka,kb,pa,pb,exA,exB,rev,hunt,block});
  assert.equal(g.e.life,life,'ライフ '+msg);
  assert.equal(!g.p.field.includes(a),ad,'攻撃役 '+msg);
  assert.equal(!g.e.field.includes(b),bd,'守る札 '+msg);
  const h=seen.find(([m])=>m==='hunt');
  assert.equal(!!h,ka.includes('奇襲'),'奇襲の指名 '+msg);
  if(h) assert.equal(h[1].free,!can,'直接攻撃のボタン '+msg);
  n++;
 }
 return n;
}

/* ---------- 個別の場面 ---------- */
async function cases(){
 // 相手（AI）は、幻影＋奇襲で削りきれるなら直接攻撃を選ぶ。修羅もあれば、ライフ2でも
 for(const [k,life,direct] of [[['奇襲','幻影'],1,true],[['奇襲','幻影'],3,false],[['奇襲','幻影','修羅'],2,true],[['奇襲'],1,false]]){
  T.set({...game(life,3),turn:'e'});
  const a=card('e',6,k); card('p',3,[]);
  assert.equal(T.aiHunt(a,1)===null,direct,`AIの奇襲 ${k} ライフ${life}`);
 }
 // 幻影や奇襲をほかの札からもらったときも同じ
 for(const [k,fx] of [[['奇襲'],{t:'S_MOON'}],[['幻影'],{t:'S_LEAD',n:4}]]){
  T.set(game());
  const a=card('p',2,k); card('p',1,[],fx); card('e',6,[]);
  let free=null; T.ask=async(m,d)=>{ if(m==='hunt') free=d.free; return null; };
  await T.attack('p',a);
  assert.equal(free,true); assert.equal(T.G().e.life,2);
 }
 // 修羅の2回目の前に、仲間が倒れてパワーが下がり、塗壁に止められたら、もう攻撃できない
 T.set(game());
 const a=card('p',3,['修羅','奇襲','祟り']),ally=card('p',1,[],{t:'S_ALLY',n:2}),r=card('e',2,[],{t:'D_KILL'}); card('e',6,[],{t:'S_NOATK_LE',n:3});
 vm.runInContext('pickWas=pick;pick=async(sk,cs,...x)=>sk==="e"?cs.find(c=>c.u===U):pickWas(sk,cs,...x)',Object.assign(ctx,{U:ally.u,pickWas:null}));
 let frenzy=0; T.ask=async m=>{ if(m==='frenzy') frenzy++; return m==='hunt'?r.u:true; };
 await T.attack('p',a);
 vm.runInContext('pick=pickWas',ctx);
 assert.ok(T.atkStop(a)); assert.equal(frenzy,0,'止められた札が2回目の攻撃をした');
}

// 回生：1度だけ討死して復活し、討死の効果は復活のときだけ（次の討死では出ない）、召喚の効果は出ない
async function rebirth(){
 T.setRUN(null); T.ask=async()=>assert.fail('入力はいらないはず');
 const g0=()=>{ const g=game(); T.set(g); return g; };
 { const g=g0(),c=card('e',2,['回生'],{t:'D_DMG',n:1}),d=card('e',1,[],{t:'S_AVENGE',n:2});
  await T.kill([c]); assert.ok(g.e.field[0]===c&&c.ex&&!c.out); assert.deepEqual([g.p.life,T.pw(d),g.e.disc.length],[2,3,0]);
  await T.kill([c]); assert.ok(!g.e.field.includes(c)); assert.deepEqual([g.p.life,T.pw(d),g.e.disc.length],[2,5,1]); }
 { const g=g0(); await T.kill([card('e',2,['回生'],{t:'P_DMG',n:1})]); assert.equal(g.p.life,3,'召喚の効果が出た'); }
 // アマテラスがいっしょに倒れても、回生をもらっていた札は復活する
 { const g=g0(),sun=card('e',8,[],{t:'S_SUN',n:1}),c=card('e',3,[]); await T.kill([sun,c]); assert.ok(g.e.field.length===1&&g.e.field[0]===c); }
 // 牛鬼の力＋回生：復活したうえで、倒した札を奪う
 { const g=g0(),a=card('p',9,[]); card('e',3,['回生'],{t:'D_TAKE'}); T.ask=async()=>null;
  vm.runInContext('blockWas=aiBlock;aiBlock=(a,el)=>el[0]',Object.assign(ctx,{blockWas:null}));
  await T.attack('p',a); vm.runInContext('aiBlock=blockWas',ctx);
  assert.deepEqual([g.p.field.length,g.e.field.length],[0,2]); assert.equal(g.p.life,3); assert.equal(g.e.life,3); }
}

// クシナダの加護、キーワードを封じる札、効果に選ばれない札
async function support(){
 T.setRUN(null);
 const g0=()=>{ const g=game(); T.set(g); return g; };
 const princess=g=>{ const id=card('p',1,['回生'],{t:'P_BLESS'}).id,k=T.mk(id,'p'); g.p.field.pop(); g.p.hand=[k]; return k; };
 // 加護：選んだ札だけが幻影と回生を持ち、クシナダが場を離れるか、選んだ札が奪われると終わる
 { const g=g0(),big=card('p',8,[]),mid=card('p',5,[]),k=princess(g);
  T.ask=async(m,d)=>{ assert.equal(m,'target'); assert.ok(!d.cs.includes(k.u)); return big.u; };
  await T.doPlay('p',k.u);
  assert.ok(T.has(big,'幻影')&&T.has(big,'回生')&&!T.has(mid,'幻影')&&!T.has(k,'幻影'));
  await T.kill([big]); assert.ok(big.ex&&g.p.field.includes(big));
  g.p.field.splice(g.p.field.indexOf(big),1); g.e.field.push(big); assert.ok(!T.has(big,'幻影'));
  g.e.field.pop(); g.p.field.push(big); assert.ok(T.has(big,'幻影'));
  await T.kill([k]); assert.ok(T.has(big,'幻影'),'回生で復活したクシナダは守りつづける');
  await T.kill([k]); assert.ok(!g.p.field.includes(k)&&!T.has(big,'幻影')); }
 // 場にほかの札がなければ、何も選ばない
 { const g=g0(),k=princess(g); T.ask=async()=>assert.fail('選ぶ札はないはず'); await T.doPlay('p',k.u); assert.ok(!k.bless); }
 // 封じる札：相手だけに効く。もらったキーワードも使えない。一つ目小僧がいると止まる
 { const g=g0(),own=card('e',3,['幻影','回生']),x=card('p',3,['幻影','回生']),y=card('p',2,[]); card('p',5,[],{t:'S_MOON'}); const sun=card('e',8,[],{t:'S_SUN',n:0,ban:'幻影'});
  assert.ok(T.has(own,'幻影')&&!T.has(x,'幻影')&&T.has(x,'回生')&&!T.has(y,'幻影'));
  const b=card('e',9,[],{t:'S_BAN',ban:'回生'}); assert.ok(!T.has(x,'回生')&&T.has(own,'回生'));
  await T.kill([x]); assert.ok(!g.p.field.includes(x),'回生を封じたのに復活した');
  card('p',1,[],{t:'S_NOSTAND'}); assert.ok(T.has(y,'幻影')&&!T.fxOf(sun)&&!T.fxOf(b)); }
 // 選ばれない札：選ぶ効果の候補に出ない。「すべて」の効果と奇襲は受ける
 for(const [t,n] of [['P_KILL_LE',9],['P_KILL_GE',1],['P_KILL_MAX'],['P_STEAL_LE',9],['P_STEAL_MIN',9],['P_SEAL'],['P_FEW']]) for(const only of [true,false]){
  const g=g0(),w=card('e',t==='P_STEAL_MIN'?2:7,['修羅'],{t:'S_WARD'}),o=[]; if(!only) o.push(card('e',5,['修羅']),card('e',5,['修羅'])); else card('e',5,[],{t:'S_WARD'});
  const id=card('p',4,[],{t,n}).id; g.p.field.pop(); const c=T.mk(id,'p'); g.p.hand=[c]; let asked=0;
  T.ask=async(m,d)=>{ asked++; assert.deepEqual([...d.cs].sort(),o.map(x=>x.u).sort(),t); return d.cs[0]; };
  await T.doPlay('p',c.u);
  assert.equal(asked,only?0:1,t); assert.ok(g.e.field.includes(w)&&!w.ex); assert.equal(T.has(w,'修羅'),true); }
 for(const f of [{t:'D_KILL'},{t:'D_STEAL',n:9},{t:'D_NULL',n:2}]){ const g=g0(),w=card('e',3,[],{t:'S_WARD'}); T.ask=async()=>assert.fail('選べる札はないはず'); await T.kill([card('p',2,[],f)]); assert.ok(g.e.field.includes(w)&&!w.nul); }
 { const g=g0(),w=card('e',3,[],{t:'S_WARD'}),id=card('p',4,[],{t:'P_SWEEP_LE',n:3}).id; g.p.field.pop(); const c=T.mk(id,'p'); g.p.hand=[c]; await T.doPlay('p',c.u); assert.ok(!g.e.field.includes(w)); }
 { g0(); const w=card('e',3,[],{t:'S_WARD'}),a=card('p',5,['奇襲']); T.ask=async(m,d)=>{ assert.ok(d.cs.includes(w.u)); return w.u; }; await T.attack('p',a); assert.ok(!T.G().e.field.includes(w)); }
 // 討死の回復は、回生と合わせて1回だけ
 { const g=g0(),c=card('p',6,['回生'],{t:'D_HEAL',n:2}); await T.kill([c]); assert.equal(g.p.life,5); g.p.life=1; await T.kill([c]); assert.equal(g.p.life,1); }
}

// お守り：それぞれ戦いで1回だけ、あなたの側にだけ効く
async function charms(){
 const set=(ids,g)=>{ T.set(g); T.setRUN({charms:ids}); T.ask=async m=>m==='hunt'||m==='block'?null:true; };
 const hand=(sk,n)=>{ T.G()[sk].hand=Array.from({length:n},()=>T.mk('tajikarao',sk)); };
 // 憑依されたとき：鈴は最初の1枚を守る。呪い返しは最初の1回だけ、相手の手札を1枚捨てさせる
 vm.runInContext('stealWas=aiSteal;aiSteal=()=>true',Object.assign(ctx,{stealWas:null}));
 for(const [ids,stolen,lost] of [[[],[true,true],[0,0]],[['suzu'],[false,true],[0,0]],[['noroi'],[true,true],[1,1]],[['suzu','noroi'],[false,true],[0,1]]]){
  const g=game(); g.e.bugs=2; g.p.bugs=1; set(ids,g); hand('p',2); hand('e',3);
  for(const i of [0,1]){ assert.equal(await T.doPlay('p',g.p.hand[0].u),stolen[i],ids+' 憑依'); assert.equal(g.e.disc.length,lost[i],ids+' 捨て札'); }
  assert.equal(await T.doPlay('e',g.e.hand[0].u),true); assert.equal(g.p.disc.length,0);
 }
 vm.runInContext('aiSteal=stealWas',ctx);
 // 破壊されたとき：人形は1枚目が残り、反魂香は手札に戻る。両方あれば、人形が先
 for(const [ids,field,hd,disc] of [[[],0,0,3],[['ningyo'],1,0,2],[['hangon'],0,1,2],[['ningyo','hangon'],1,1,1]]){
  const g=game(); set(ids,g);
  for(const sk of ['p','e']) await T.kill([card(sk,3,[]),card(sk,4,[]),card(sk,5,[])]);
  assert.deepEqual([g.p.field.length,g.p.hand.length,g.p.disc.length],[field,hd,disc],ids+' 破壊');
  assert.equal(g.e.disc.length,3,'相手には効かない');
 }
 // 回生で復活できるときは、人形を使わない
 { const g=game(); set(['ningyo'],g); const a=card('p',3,['回生']); await T.kill([a]); assert.ok(a.ex&&!g.used); }
 // 黄泉の手形：相手の最初の捨て札だけ、自分の場に来る
 { const g=game(); set(['yomi'],g); await T.charmAfter(); assert.ok(!g.used); g.e.disc.push('kappa','gaki'); await T.charmAfter(); await T.charmAfter();
  assert.deepEqual(g.p.field.map(c=>c.id+c.o).join(),'kappae'); assert.equal(g.e.disc.join(),'gaki'); }
 // 最初の札がパワー6以上なら出せず、次の札にも効かない
 { const g=game(); set(['yomi'],g); g.e.disc.push('orochi'); await T.charmAfter(); g.e.disc.push('gaki'); await T.charmAfter(); assert.equal(g.p.field.length,0); assert.equal(g.e.disc.length,2); }
 // 三途の渡し賃：ライフが1になり、捨て札があるときに1回だけ
 { const g=game(2,3); set(['sanzu'],g); g.p.disc.push('kappa','gaki'); await T.charmAfter(); assert.equal(g.p.field.length,0);
  g.p.life=1; await T.charmAfter(); await T.charmAfter(); assert.equal(g.p.field.length,1); assert.equal(g.p.disc.length,1); }
 // 火車の車輪：最初に破壊されたときだけ、相手の札を1枚道連れにする
 { const g=game(); set(['kasha'],g); const es=[5,2,7].map(p=>card('e',p,[])); const a=card('p',3,[]),b=card('p',3,[]); await T.kill([a]); assert.ok(g.e.field.length===2&&!g.e.field.includes(es[1])); await T.kill([b]); assert.equal(g.e.field.length,2); }
 // 蘇りの勾玉：憑依されたら1回だけ。捨て札がないうちは使わない
 { const g=game(); g.e.bugs=3; set(['yomigaeri'],g); hand('p',3); vm.runInContext('stealWas=aiSteal;aiSteal=()=>true',ctx);
  await T.doPlay('p',g.p.hand[0].u); assert.ok(!g.used); g.p.disc.push('kappa','gaki');
  await T.doPlay('p',g.p.hand[0].u); await T.doPlay('p',g.p.hand[0].u); assert.equal(g.p.field.length,1); assert.equal(g.p.disc.length,1); vm.runInContext('aiSteal=stealWas',ctx); }
 T.setRUN(null);
}

/* ---------- 2) でたらめな対戦 ---------- */
const effects=new Set();
function check(where){
 const g=T.G(),all=[g.p,g.e],bad=m=>assert.fail(`${where}：${m}\n${g.log.slice(-12).map(l=>l.t).join('\n')}`);
 const n=all.reduce((t,s)=>t+s.deck.length+s.hand.length+s.field.length+s.disc.length,0)+(g.pend?1:0);
 if(n!==20) bad(`札が${n}枚ある`);
 const us=all.flatMap(s=>[...s.hand,...s.field]).map(c=>c.u);
 if(new Set(us).size!==us.length) bad('同じ札が2か所にある');
 for(const s of all){
  if(s.field.length>T.FIELD_MAX) bad('場の札が多すぎる');
  if(!(s.life>=0&&s.life<=5)||s.bugs<0) bad('ライフか憑依がおかしい');
  for(const c of s.field){
   if(c.real&&c.u!==g.atk) bad('攻撃していない札が化けたまま');
   if(c.out) bad('復活したのに消えたまま');
   if(!(T.pw(c)>=1)) bad('パワーがおかしい');
   const f=T.fxOf(c); if(f) effects.add(f.t);
  }
 }
}
async function battles(n){
 const normal=Object.keys(C).filter(id=>!/^t\d/.test(id)&&!id.includes('~'));
 let turns=0,kinds={};
 for(let i=0;i<n;i++){
  const deck=()=>Array.from({length:10},()=>Math.random()<0.5?pick(normal):T.rollCard(pick(['event','boss','jack','odd'])));
  const g=game(3+rnd(2),3+rnd(2)); g.turn=pick(['p','e']);
  for(const s of [g.p,g.e]){ s.deck=deck(); s.bugs=rnd(4); }
  T.set(g); T.setRUN({charms:T.CHARMS.map(x=>x.id).filter(()=>Math.random()<0.5)}); T.refill(g.p); T.refill(g.e);
  let steps=0;
  T.ask=async(m,d)=>{
   if(++steps>600) assert.fail('対戦が終わらない\n'+g.log.slice(-20).map(l=>l.t).join('\n'));
   kinds[m]=(kinds[m]||0)+1; turns++;
   check(m);
   const a=g.atk&&[...g.p.field,...g.e.field].find(c=>c.u===g.atk);
   if(d.cs) assert.ok(d.cs.length,'選べる札がない：'+m);
   if(m==='act'){
    const o=[...(g.p.field.length<T.FIELD_MAX?g.p.hand.map(c=>({t:'play',u:c.u})):[]),...g.p.field.filter(c=>!T.atkStop(c)).map(c=>({t:'atk',u:c.u}))];
    assert.ok(o.length,'手番に何もできない'); return pick(o);
   }
   if(m==='hunt'){
    const free=g.e.field.every(c=>T.has(a,'幻影')&&!T.has(c,'幻影')); assert.equal(d.free,free);
    return Math.random()<0.4?null:pick(d.cs);
   }
   if(m==='block'){ for(const u of d.cs) assert.ok(!T.has(a,'幻影')||T.has(g.p.field.find(c=>c.u===u),'幻影')); return Math.random()<0.4?null:pick(d.cs); }
   if(m==='frenzy'){ assert.ok(T.has(a,'修羅')&&!T.atkStop(a)); return Math.random()<0.8; }
   if(m==='target') return d.skip&&Math.random()<0.3?null:pick(d.cs);
   if(m==='disc') return rnd(d.ids.length);
   if(m==='steal') return Math.random()<0.5;
   assert.fail('知らない入力待ち：'+m);
  };
  await T.battleLoop();
  if(errors.length) throw errors[0];
  check('決着'); assert.ok(g.over&&g.loser);
 }
 return {turns,kinds};
}
(async()=>{
 await cases();
 await rebirth();
 await support();
 await charms();
 const k=await keywords();
 vm.runInContext(read('ai').match(/function aiBlock[\s\S]*?\n}/)[0].replace('function aiBlock','aiBlock=function'),ctx);
 const b=await battles(N);
 console.log(`OK キーワードの組み合わせ${k}通り / でたらめな対戦${N}回（入力${b.turns}回）`);
 console.log('入力待ちの種類',b.kinds,'場で見た効果',effects.size,'種類');
})().catch(e=>{ console.error('NG',e.message||e,e.stack); process.exit(1); });
