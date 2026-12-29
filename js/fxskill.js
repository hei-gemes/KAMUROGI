// キーワードと、札の効果の演出：何が起きたかを、目で見てわかるようにする
// 決まりは js/fx.js と同じ。どれも1秒ほどで終わり、要素を消す。動かすのは transform と opacity だけ。ぼかし（filter）は使わない
// 演出オフのときは何も出さず、待ち時間も入らない（await するものは、すぐ解ける）
'use strict';

// #fxo に置く小さな部品。x・y＝中心
function bit(cls,x,y,w,h,html){
 const e=document.createElement('i');
 e.className=cls; e.style.cssText=`left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px`;
 if(html) e.innerHTML=html;
 fxo.append(e);
 return e;
}
const gone=e=>()=>e.remove();
// 画面の部品（el）の中心
function mid(el){
 if(!el) return null;
 const a=$('#app').getBoundingClientRect(),r=el.getBoundingClientRect();
 return {x:r.left-a.left+r.width/2,y:r.top-a.top+r.height/2,w:r.width,h:r.height};
}
const lifeSpot=sk=>mid($(`#${sk}bar .dots`));
// 手札の場所。相手の手札は見えないので、上の帯の「手札」の数のところ
const handSpot=sk=>mid(sk==='p'?$('#hand'):$('#ebar .st:last-child'));
const handEl=u=>document.querySelector(`#hand [data-u="${u}"]`);
const go=(x,y,s,r)=>`translate(${x}px,${y}px) scale(${s}) rotate(${r||0}deg)`;

/* ---------- キーワード ---------- */
// word＝判子の文字 u＝その札 to＝相手の札
function kwFx(word,u,to){
 const el=fxOn()&&u&&fieldEl(u);
 if(!el) return;
 const s=spotOf(u);
 if(word==='猛毒') bubbles(s,to&&spotOf(to));
 else if(word==='強靭') clang(el,s);
 else if(word==='隠密'||word==='化ける') smoke(el,s);
 else if(word==='狂乱') rage(el);
 else if(word==='狩猟') claw(to);
 else if(word==='身代わり') ring(s,'gold');
}
// 猛毒：紫の泡がぶくぶくわいて、相手の札へ流れ、まとわりついてはじける
function bubbles(s,t){
 for(let i=0;i<16;i++){
  const z=12+Math.random()*(i%4?14:26),x=s.x+(Math.random()-.5)*s.w*1.1,y=s.y+(Math.random()-.2)*s.h*.8,side=i%2?1:-1;
  const mx=t?t.x-x+(Math.random()-.5)*t.w*1.2:(Math.random()-.5)*60,my=t?t.y-y+(Math.random()-.5)*t.h*1.1:-60-Math.random()*40;
  const e=bit('bubble',x,y,z,z);
  play(e,[{transform:go(0,10,.1),opacity:0},{transform:go(side*5,-6,1.1),opacity:1,offset:.22},{transform:go(-side*4,-16,1),opacity:1,offset:.36,easing:'ease-in-out'},{transform:go(mx,my,1),opacity:1,offset:.76},{transform:go(mx+side*3,my-7,1.12),opacity:1,offset:.92},{transform:go(mx+side*3,my-8,1.7),opacity:0}],{duration:780+i*14,delay:i*16,fill:'both'},gone(e));
 }
 // はじけた泡のしぶき
 spark('venom',t||s,.8);
}
// 強靭：火花をちらして、はじき返す
function clang(el,s){
 ring(s,'gold');
 spark('tough',s);
 const r=x=>({transform:`translateX(${x}px)`});
 play(el,[r(0),r(-6),r(6),r(-4),r(3),r(0)],{duration:320});
 const e=bit('shine',s.x,s.y,s.w,s.h,'<b></b>');
 play(e.firstChild,[{transform:'translateX(-130%) skewX(-20deg)'},{transform:'translateX(260%) skewX(-20deg)'}],{duration:420,delay:120,fill:'both'},gone(e));
}
// 広がる輪
function ring(s,cls){
 play(bit('ring-fx '+cls,s.x,s.y,s.h,s.h),[{transform:'scale(.5)',opacity:1},{transform:'scale(1.7)',opacity:0}],{duration:460,easing:'ease-out'},function(){ this.effect.target.remove(); });
}
// 隠密：煙につつまれて、姿がうすくなる
function smoke(el,s){
 play(el,[{opacity:1},{opacity:.08,offset:.3},{opacity:.08,offset:.65},{opacity:1}],{duration:900});
 for(let i=0;i<9;i++){
  const a=i*.7,z=s.w*(.8+Math.random()*.5),x=Math.cos(a)*s.w*.75,y=Math.sin(a)*s.h*.5-16;
  play(bit('fog ash',s.x,s.y+s.h*.1,z,z),[{transform:go(0,0,.3),opacity:0},{transform:go(x*.5,y*.5,1),opacity:.9,offset:.25},{transform:go(x,y,1.5,40),opacity:0}],{duration:760+i*18,easing:'ease-out'},function(){ this.effect.target.remove(); });
 }
}
// 狂乱：赤い残像が左右にぶれる
function rage(el){
 const g=grab(el);
 for(const [d,o,t] of [[-1,.8,0],[1,.8,60],[-1.8,.5,120],[1.8,.5,180]]){
  const e=ghost({...g,el:el.cloneNode(true)},'rage');
  play(e,[{transform:go(0,0,1.05),opacity:0},{transform:go(d*g.w*.35,0,1.08,d*3),opacity:o,offset:.35},{transform:go(d*g.w*.55,0,1.1,d*5),opacity:0}],{duration:560,delay:t,fill:'both',easing:'ease-out'},gone(e));
 }
}
// 狩猟：指名した札に、爪あとが3本走る
function claw(to){
 const el=to&&fieldEl(to);
 if(!el) return;
 const s=spotOf(to),z=s.h*1.25,p='M8 4Q58 40 88 98Q50 52 8 4Z';
 const e=bit('claw',s.x,s.y,z,z,[-28,-6,16].map(x=>`<svg viewBox="0 0 100 100"><path d="${p}" transform="translate(${x} ${-x*.35})"/></svg>`).join(''));
 [...e.children].forEach((c,i)=>play(c,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:110,delay:120+i*70,fill:'both',easing:'ease-in'}));
 play(e,[{opacity:1},{opacity:1,offset:.65},{opacity:0}],{duration:900},gone(e));
 play(el,[{transform:'none'},{transform:'translateX(-5px) rotate(-3deg)',offset:.3},{transform:'translateX(4px) rotate(2deg)',offset:.6},{transform:'none'}],{duration:260,delay:130});
}

/* ---------- 効果：ライフ ---------- */
// from（場所）から光の玉が飛んで、sk のライフに当たる
function shoot(from,sk){
 const t=fxOn()&&from&&lifeSpot(sk);
 if(!t) return Promise.resolve();
 const ms=340,dx=t.x-from.x,dy=t.y-from.y,e=bit('orb fire',from.x,from.y,46,46);
 play(e,[{transform:go(0,0,.2),opacity:0},{transform:go(-dx*.06,-dy*.06,1.2),opacity:1,offset:.35,easing:'ease-in'},{transform:go(dx,dy,.8),opacity:1}],{duration:ms,fill:'forwards'},gone(e));
 flameOn(e,ms/1000,[255,120,60]);
 spark('hit',t,ms/1000);
 return wait(ms);
}
// ライフが増えた：新しい勾玉がともって、「+1」が浮かぶ（描き直したあとに呼ぶ）
function lifeGain(sk,from){
 if(!fxOn()||!G||G[sk].life<=from) return;
 const ds=[...document.querySelectorAll(`#${sk}bar .dots i`)].slice(from,G[sk].life).map(mid),n=ds.length;
 if(!n) return;
 ds.forEach((d,i)=>{
  const e=bit('lamp-on',d.x,d.y,44,44);
  play(e,[{transform:'scale(2)',opacity:0},{transform:'scale(.7)',opacity:1,offset:.45},{transform:'scale(1.3)',opacity:0}],{duration:700,delay:i*110,fill:'both'},gone(e));
 });
 const x=ds.reduce((a,d)=>a+d.x,0)/n,y=ds[0].y,up=sk==='e'?1:-1,b=bit('gain',x,y,60,24,'+'+n);
 spark('heal',{x,y,w:30,h:14},.25);
 play(b,[{transform:go(0,4*up,.5),opacity:0},{transform:go(0,18*up,1.2),opacity:1,offset:.25},{transform:go(0,24*up,1),opacity:1,offset:.7},{transform:go(0,34*up,1),opacity:0}],{duration:1000},gone(b));
}
// ライフの入れ替え：2つの光がすれちがう
function swapLives(){
 if(!fxOn()) return Promise.resolve();
 const p=lifeSpot('p'),e=lifeSpot('e'),ms=520;
 for(const [a,b,c,side] of [[p,e,'fire',-1],[e,p,'wisp',1]]){
  const o=bit('orb '+c,a.x,a.y,52,52),dx=b.x-a.x,dy=b.y-a.y;
  play(o,[{transform:go(0,0,.3),opacity:0},{transform:go(dx*.12,dy*.12,1.2),opacity:1,offset:.2,easing:'ease-in'},{transform:go(dx*.5+side*70,dy*.5,1.3),opacity:1,offset:.6,easing:'ease-out'},{transform:go(dx,dy,.8),opacity:1}],{duration:ms},gone(o));
 }
 return wait(ms);
}

/* ---------- 効果：破壊 ---------- */
// from＝効果を出した札（番号か、もういないときは場所）。us＝破壊する札。wide＝一掃（光の波が場を走る）
function strike(from,us,wide){
 const ts=fxOn()?us.map(u=>[u,spotOf(u)]).filter(x=>x[1]):[];
 if(!ts.length) return Promise.resolve();
 const f=typeof from==='number'?spotOf(from):from;
 if(wide){
  const fld=mid(fieldEl(ts[0][0]).closest('.fld')),ms=360,W=fld.w,right=!!(f&&f.x>fld.w/2),d=right?-1:1;
  const e=bit('wave',fld.x,fld.y,130,fld.h);
  play(e,[{transform:`translateX(${-d*(W/2+70)}px) scaleX(${d})`},{transform:`translateX(${d*(W/2+70)}px) scaleX(${d})`}],{duration:ms,easing:'cubic-bezier(.5,0,.7,1)'},gone(e));
  ts.forEach(([u,s])=>jolt(fieldEl(u),ms*(d>0?s.x:W-s.x)/W));
  return wait(ms);
 }
 const s=ts[0][1],ms=300;
 // 筆で切ったような、ななめの一太刀
 const e=bit('slash',s.x,s.y,s.h*2,s.h*.26);
 play(e,[{transform:'rotate(-38deg) scaleX(0)',opacity:1},{transform:'rotate(-38deg) scaleX(1)',opacity:1,offset:.45,easing:'ease-out'},{transform:'rotate(-38deg) scale(1.15,.1)',opacity:0}],{duration:ms+140,easing:'ease-in'},gone(e));
 jolt(fieldEl(ts[0][0]),130);
 shake(4,130);
 return wait(ms);
}
function jolt(el,delay){
 if(el) play(el,[{transform:'none'},{transform:'translate(5px,-4px) rotate(5deg)'},{transform:'translate(-4px,2px) rotate(-4deg)'},{transform:'none'}],{duration:200,delay});
}

/* ---------- 効果：奪う ---------- */
// 奪った札に糸がのびて、ぴんと張ってから、自分の場へ引き寄せる（描き直したあとに呼ぶ）
function threadSteal(u,from){
 const el=fxOn()&&fieldEl(u);
 if(!el||!from) return;
 const t=grab(el),ms=700,dx=t.x-from.x,dy=t.y-from.y;
 play(el,[{opacity:0},{opacity:0,offset:.98},{opacity:1}],{duration:ms});
 threads(from,t,ms,.28,.5);
 const s=t.w/from.w,e=ghost(from,'caught');
 play(e,[{transform:go(0,0,1)},{transform:go(0,0,1),offset:.28},{transform:go(-dx*.03,-dy*.03,1.05,-5),offset:.4},{transform:go(0,0,1.05,4),offset:.5,easing:'cubic-bezier(.6,0,.9,.6)'},{transform:go(dx,dy,s)}],{duration:ms},gone(e));
 spark('play',t,ms/1000);
 shake(3,ms);
}
// a（相手の札）と b（引く側）のあいだに、赤い糸を3本はる。b から a へのびて（〜k1）、張って（〜k2）、縮む
function threads(a,b,ms,k1,k2){
 const dx=a.x-b.x,dy=a.y-b.y,len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx);
 for(const o of [-.3,0,.3]){
  const e=document.createElement('i'),r=`translate(${o*a.w}px,${-Math.abs(o)*14}px) rotate(${ang}rad) `;
  e.className='thread'; e.style.cssText=`left:${b.x}px;top:${b.y}px;width:${len}px`;
  fxo.append(e);
  play(e,[{transform:r+'scaleX(0)',easing:'ease-out'},{transform:r+'scaleX(1)',offset:k1},{transform:r+'scaleX(1)',offset:k2,easing:'cubic-bezier(.6,0,.9,.6)'},{transform:r+'scaleX(0)'}],{duration:ms},gone(e));
 }
}
// 奪ったキーワードの字が、玉になって飛んでくる（スサノオ）
function pullKw(t,u){
 const a=fxOn()&&spotOf(t.u),b=spotOf(u),ks=kwOf(t);
 if(!a||!b||!ks.length) return Promise.resolve();
 const ms=560;
 ks.forEach((k,i)=>{
  const off=(i-(ks.length-1)/2)*34,e=bit('kwball',a.x+off,a.y,38,38,KW[k]);
  play(e,[{transform:go(0,0,.3),opacity:0},{transform:go(0,-12,1.25),opacity:1,offset:.4,easing:'ease-in'},{transform:go(b.x-a.x-off,b.y-a.y,.7),opacity:1}],{duration:ms,delay:i*60,fill:'both'},gone(e));
 });
 jolt(fieldEl(t.u),120);
 spark('bug',b,(ms+ks.length*60-60)/1000);
 return wait(ms+(ks.length-1)*60);
}

/* ---------- 効果：手札 ---------- */
// 手札の札の写し。消す前に取っておく。相手の手札は見えないので、「手札」の数の下に表向きで出す（捨てた札・奪った札の名前は、もともと知らされる）
function grabHand(sk,c,i){
 if(!fxOn()) return null;
 if(sk==='p') return grab(handEl(c.u));
 const h=handSpot('e'),b=document.createElement('div'),w=66,W=$('#app').clientWidth;
 b.innerHTML=cardHTML(c,'',true);
 return {el:b.firstElementChild,x:Math.min(W-w/2-8,h.x)-(i%4)*(w+6),y:h.y+78,w,h:w*1.4,pop:h};
}
// 捨てた札が燃える。自分の札は手札の場所から少し浮かんで、相手の札は「手札」から落ちてきて燃える
// 呼んだ側が描き直したあとに動きだす。i＝何枚目か（少しずつずらす）
function burnHand(g,i){
 if(!g) return;
 setTimeout(()=>{
  if(!fxOn()) return;
  const up=g.pop?0:-g.h*.75,e=ghost(g,'burning'),ms=820;
  const a=g.pop?go(g.pop.x-g.x,g.pop.y-g.y,.2):go(0,0,1);
  play(e,[{transform:a,opacity:g.pop?0:1,clipPath:'inset(0 0 0 0)',easing:'ease-out'},{transform:go(0,up,1),opacity:1,clipPath:'inset(0 0 0 0)',offset:.35},{transform:go(0,up-8,1),opacity:.7,clipPath:'inset(0 0 100% 0)'}],{duration:ms,delay:i*110,fill:'both'},gone(e));
  setTimeout(()=>{ if(e.isConnected){ const s={...g,y:g.y+up}; spark('kill',s); paper(s,.5); } },ms*.35+i*110);
 },0);
}
// 札（g）が sk の手札へ飛んでいく。u＝手札に入った札（自分のとき、着くまで隠しておく）
function flyHand(g,sk,u,delay=0){
 if(!g||!fxOn()) return;
 const el=sk==='p'&&handEl(u),t=el?mid(el):handSpot(sk),ms=520,e=ghost(g,'caught'),k=sk==='p'?1:.2;
 if(el) play(el,[{opacity:0},{opacity:0,offset:.97},{opacity:1}],{duration:ms+delay});
 const dx=t.x-g.x,dy=t.y-g.y;
 play(e,[{transform:go(0,0,1)},{transform:go(-dx*.05,-dy*.05-10,1.12,-6),offset:.35,easing:'ease-in'},{transform:go(dx,dy,k,8),opacity:sk==='p'?1:.3}],{duration:ms,delay,fill:'both'},gone(e));
}
// 捨て札からもどる札：効果を出した札（by）から光とともに出て、手札へ入る
function callBack(c,sk,by,delay=0){
 const s=fxOn()&&spotOf(by);
 if(!s) return;
 const b=document.createElement('div');
 b.innerHTML=cardHTML(c,'',true);
 if(!delay) ring(s,'jade');
 flyHand({el:b.firstElementChild,x:s.x,y:s.y,w:s.w*.9,h:s.h*.9},sk,c.u,delay);
}

/* ---------- 効果：そのほか ---------- */
// 喰らう：食べられた札が、くるくる回って吸いこまれる
function eatCard(g,u){
 const el=fxOn()&&g&&fieldEl(u);
 if(!el) return;
 const t=spotOf(u),e=ghost(g,'caught'),dx=t.x-g.x,dy=t.y-g.y;
 play(e,[{transform:go(0,0,1),opacity:1},{transform:go(0,-14,1.1,-12),opacity:1,offset:.3,easing:'ease-in'},{transform:go(dx,dy,.08,300),opacity:.8}],{duration:480},gone(e));
 play(el,[{transform:'none'},{transform:'scale(1.28)',offset:.35},{transform:'none'}],{duration:300,delay:440,easing:'ease-out'});
 spark('kill',t,.46);
}
// 捨て札から場に出る：光の柱の中を、下からのぼってくる
function riseUp(u){
 const el=fxOn()&&fieldEl(u);
 if(!el) return;
 const s=spotOf(u),e=bit('pillar',s.x,s.y-s.h*.4,s.w*1.3,s.h*2.6);
 play(e,[{transform:'scaleX(0)',opacity:0},{transform:'scaleX(1)',opacity:1,offset:.25},{transform:'scaleX(1)',opacity:.9,offset:.65},{transform:'scaleX(.1)',opacity:0}],{duration:760},gone(e));
 play(el,[{transform:'translateY(46px) scale(.8)',opacity:0},{transform:'translateY(46px) scale(.8)',opacity:0,offset:.2},{transform:'translateY(-8px) scale(1.05)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:640,easing:'ease-out'});
 spark('heal',s,.4);
}
// 無効：「封」のお札が、ぺたりと貼りつく
function sealTag(u){
 const s=fxOn()&&spotOf(u);
 if(!s) return;
 const e=bit('ofuda',s.x,s.y,s.w*.42,s.h*.82,'封');
 play(e,[{transform:'scale(2.4) rotate(-16deg)',opacity:0},{transform:'scale(.94) rotate(-6deg)',opacity:1,offset:.25},{transform:'scale(1) rotate(-6deg)',opacity:1,offset:.75},{transform:'scale(1) rotate(-6deg)',opacity:0}],{duration:900,easing:'ease-in'},gone(e));
 shake(2,200);
}
