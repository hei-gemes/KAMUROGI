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
const handSpot=sk=>mid(sk==='p'?$('#hand'):$('#ebar .cnt'));
const handEl=u=>document.querySelector(`#hand [data-u="${u}"]`);
const go=(x,y,s,r)=>`translate(${x}px,${y}px) scale(${s}) rotate(${r||0}deg)`;

/* ---------- キーワード ---------- */
// word＝発動の文字 u＝その札 to＝相手の札
function kwFx(word,u,to){
 const el=fxOn()&&u&&fieldEl(u);
 if(!el) return;
 const s=spotOf(u);
 if(word==='祟り') curse(to);
 else if(word==='回生') reborn(u);
 else if(word==='幻影') mirage(el,s);
 else if(word==='化ける') smoke(el,s);
 else if(word==='修羅') asura(el);
 else if(word==='奇襲') ambush(el,to);
 else if(word==='身代わり') ring(s,'gold');
}
// 祟り：赤紫の炎をまとった五寸釘が、相手の札に3回打ちこまれる
function curse(to){
 const t=to&&spotOf(to);
 if(!t) return;
 const H=t.h*1.5,W=H*0.34,hits=[230,410,590],end=900;
 // 釘の先は札のまん中。沈んだぶんだけ、下を切り取る
 const aura=bit('hex',t.x,t.y-H*.3,t.w*1.9,H*1.35),e=bit('nail',t.x,t.y-H/2,W,H,`<img src="img/fx/${FXIMG.nail}" alt="">`),im=e.firstElementChild;
 const at=(k,o=1)=>({transform:`translateY(${H*k}px)`,clipPath:`inset(-10% -60% ${Math.max(0,k*100)}% -60%)`,opacity:o});
 const f=(ms,fr)=>({...fr,offset:ms/end});
 play(im,[{...at(-.9,0),easing:'ease-in'},{...f(hits[0],at(.08)),easing:'ease-out'},{...f(330,at(.05)),easing:'ease-in'},{...f(hits[1],at(.24)),easing:'ease-out'},{...f(510,at(.21)),easing:'ease-in'},f(hits[2],at(.42)),f(780,at(.42)),at(.42,0)],{duration:end,fill:'both'},gone(e));
 play(aura,[{transform:'scale(.3)',opacity:0},{transform:'scale(1)',opacity:.9,offset:.28},{transform:'scale(1.12,1.2)',opacity:1,offset:.66},{transform:'scale(1.3,1.5)',opacity:0}],{duration:end},gone(aura));
 // 炎の舌：左右交互に、上へのぼる
 for(let i=0;i<13;i++){
  const z=t.w*(.6+Math.random()*.4),x=(Math.random()-.5)*t.w*1.3,h=bit('hexfire',t.x+x,t.y+t.h*(.35-Math.random()*.5),z,z*1.9);
  play(h,[{transform:go(0,16,.3),opacity:0},{transform:go(-x*.15,-14,1,x>0?-8:8),opacity:.95,offset:.35},{transform:go(-x*.35,-t.h*.75,.35,x>0?-14:14),opacity:0}],{duration:480,delay:40+i*32,fill:'both',easing:'ease-out'},gone(h));
 }
 hits.forEach((ms,i)=>{ spark('hex',{x:t.x,y:t.y,w:20,h:20},ms/1000); shake(3+i*1.5,ms); jolt(fieldEl(to),ms); });
}
// 広がる輪
function ring(s,cls){
 play(bit('ring-fx '+cls,s.x,s.y,s.h,s.h),[{transform:'scale(.5)',opacity:1},{transform:'scale(1.7)',opacity:0}],{duration:460,easing:'ease-out'},function(){ this.effect.target.remove(); });
}
// 幻影：姿がうすれて、青白い分身が左右にゆらゆら広がり、どれが本物かわからなくなる
function mirage(el,s){
 const g=grab(el);
 play(el,[{opacity:1},{opacity:.12,offset:.25},{opacity:.12,offset:.7},{opacity:1}],{duration:880});
 for(const [d,o] of [[-1.15,.45],[1.15,.45],[-.55,.7],[.55,.7]]){
  const e=ghost({...g,el:el.cloneNode(true)},'mirage'),x=d*g.w,at=(k,y,r)=>go(x*k,y,1,r)+` skewX(${r*2}deg)`;
  play(e,[{transform:at(0,0,0),opacity:0},{transform:at(.7,-5,d*3),opacity:o,offset:.3,easing:'ease-in-out'},{transform:at(1,4,-d*3),opacity:o,offset:.6,easing:'ease-in-out'},{transform:at(.15,0,0),opacity:0}],{duration:880,easing:'ease-out'},gone(e));
 }
 // 足もとに、うすいもや
 for(const d of [-1,0,1]){
  const z=s.w*1.2,e=bit('fog ash',s.x+d*s.w*.7,s.y+s.h*.45,z,z*.5);
  play(e,[{transform:go(-d*14,0,.5),opacity:0},{transform:go(0,0,1),opacity:.6,offset:.4},{transform:go(d*16,-4,1.3),opacity:0}],{duration:880},gone(e));
 }
}
// 化ける：煙につつまれて、姿が変わる
function smoke(el,s){
 play(el,[{opacity:1},{opacity:.08,offset:.3},{opacity:.08,offset:.65},{opacity:1}],{duration:900});
 for(let i=0;i<9;i++){
  const a=i*.7,z=s.w*(.8+Math.random()*.5),x=Math.cos(a)*s.w*.75,y=Math.sin(a)*s.h*.5-16;
  play(bit('fog ash',s.x,s.y+s.h*.1,z,z),[{transform:go(0,0,.3),opacity:0},{transform:go(x*.5,y*.5,1),opacity:.9,offset:.25},{transform:go(x,y,1.5,40),opacity:0}],{duration:760+i*18,easing:'ease-out'},function(){ this.effect.target.remove(); });
 }
}
// 修羅：透き通った赤紫の炎が、札をつつんでボワッと燃えあがる。炎の中に札がすっぽり入る大きさで、札の絵が透けて見えるうすさ（このあとの攻撃は、js/fx.js の hitStop が赤い残像を引く）
function asura(el){
 const g=grab(el),z=g.h*2.1,w=z;
 puffs('red',{...g,w:g.w*.7},8,g.w*.45,-g.h*.15,0,.4);
 const e=bit('fire',g.x,g.y-g.h*.34,w,z,`<img src="img/fx/${FXIMG.fire}" alt="">`),f=(x,y,k)=>`skewX(${k}deg) scale(${x},${y})`;
 e.style.transformOrigin='50% 88%'; // 根もとを札の下のはしに置いたまま、上へ燃えあがる
 play(e,[{transform:f(.5,.15,0),opacity:0},{transform:f(1.08,1.12,-5),opacity:.48,offset:.22},{transform:f(.96,.98,4),opacity:.43,offset:.38},{transform:f(1.05,1.08,-3),opacity:.48,offset:.54},{transform:f(.98,1.02,3),opacity:.42,offset:.7,easing:'ease-in'},{transform:f(1.08,1.25,0),opacity:0}],{duration:900,easing:'ease-out'},gone(e));
 play(el,[{transform:'none'},{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{}],{duration:300,delay:170});
 shake(4,220);
}
// 気のかたまり（cls＝ red 赤 / ink 黒）が n こ、g のまわりからふくらんで消える。r＝広がり、up＝のぼる高さ、o＝濃さ
function puffs(cls,g,n,r,up,delay=0,o=1){
 for(let i=0;i<n;i++){
  const a=(i+Math.random()*.6)/n*6.283,z=g.w*(.75+Math.random()*.55),x=Math.cos(a),y=Math.sin(a),e=bit('fog '+cls,g.x+x*g.w*.3,g.y+y*g.h*.3,z,z);
  play(e,[{transform:go(0,0,.25),opacity:0},{transform:go(x*r*.5,y*r*.5+up*.4,1.1),opacity:o,offset:.3},{transform:go(x*r,y*r+up,1.6,50),opacity:0}],{duration:560+i*22,delay:delay+i*10,fill:'both',easing:'ease-out'},gone(e));
 }
}
// 奇襲：札が黒い気にのまれ、影が黒い尾を引いて駆けぬける。すれちがいざまに十字に斬り、黒い気がはじける
function ambush(el,to){
 const t=to&&spotOf(to),s=grab(el),te=t&&fieldEl(to);
 if(!te) return;
 const dx=t.x-s.x,dy=t.y-s.y,d=Math.hypot(dx,dy)||1,ox=dx/d*t.h*.55,oy=dy/d*t.h*.55,lean=Math.max(-14,Math.min(14,dx/10));
 play(el,[{opacity:1},{opacity:.1,offset:.2},{opacity:.1,offset:.75},{opacity:1}],{duration:900});
 puffs('ink',s,8,s.w*.8,-s.h*.2);
 // 駆けぬけた道に残る、黒い尾
 for(let i=0;i<7;i++){
  const k=(i+.5)/7,z=s.w*(1.25-k*.35),e=bit('fog ink',s.x+dx*k,s.y+dy*k,z,z);
  play(e,[{transform:go(0,0,.4),opacity:0},{transform:go(0,0,1.1),opacity:1,offset:.25},{transform:go((i%2?1:-1)*16,-12,1.5,40),opacity:0}],{duration:460,delay:200+k*170,fill:'both',easing:'ease-out'},gone(e));
 }
 for(let i=2;i>=0;i--){
  const e=ghost({...s,el:el.cloneNode(true)},'shade'),o=1-i*.25;
  play(e,[{transform:go(0,0,1),opacity:0},{transform:go(-dx*.07,-dy*.07,1.05),opacity:o,offset:.4,easing:'cubic-bezier(.7,0,1,.6)'},{transform:go(dx,dy,1,lean),opacity:o,offset:.82},{transform:go(dx+ox,dy+oy,.9,lean),opacity:0}],{duration:460,delay:i*30,fill:'both'},gone(e));
 }
 puffs('ink',t,9,t.w*1.15,0,400);
 [-1,1].forEach((v,i)=>{
  const c=bit('cut',t.x,t.y,t.h*2.3,8),r=`rotate(${v*52}deg) `;
  play(c,[{transform:r+'scaleX(0)',opacity:1},{transform:r+'scaleX(1)',opacity:1,offset:.3,easing:'ease-out'},{transform:r+'scale(1.1,.15)',opacity:0}],{duration:400,delay:400+i*90,fill:'both'},gone(c));
 });
 jolt(te,430);
 spark('dark',t,.43);
 shake(7,430);
}

/* ---------- キーワード：回生 ---------- */
// 1) 燃えつきた札（g）から魂がぬけ出て、場のもとの場所へもどり、よみがえるまで浮かんで待つ
const souls={};
function soulOut(u,g){
 const h=g&&fxOn()&&spotOf(u);
 if(!h) return;
 const x=g.x-h.x,y=g.y-h.y,e=souls[u]=bit('soul',h.x,h.y,g.w*.62,g.w*.93);
 play(e,[{transform:go(x,y+g.h*.3,.2),opacity:0},{transform:go(x+4,y-6,1.15,5),opacity:1,offset:.4,easing:'ease-in-out'},{transform:go(x*.4-10,y*.4,1,-6),opacity:1,offset:.72},{transform:go(0,-6,1),opacity:1}],{duration:760,delay:120,fill:'both'});
}
// 2) 魂が札の場所へもどり、散った灰が集まって、燃えたのと逆に下から札が現れる。最後に「復活済」の印が押される
function reborn(u){
 const soul=souls[u]; delete souls[u];
 const el=fxOn()&&fieldEl(u);
 if(!el){ if(soul) soul.remove(); return; }
 const s=spotOf(u),h=s.h,ms=400,at=230,ex=el.querySelector('.exs');
 if(soul) play(soul,[{transform:go(0,-6,1),opacity:1},{transform:go(0,-h*.3,1.2),opacity:1,offset:.4,easing:'ease-in'},{transform:go(0,h*.3,.3),opacity:0}],{duration:at+60,fill:'forwards'},gone(soul));
 spark('ash',s);
 play(el,[{clipPath:'inset(100% -20% -20% -20%)'},{clipPath:'inset(-20% -20% -20% -20%)'}],{duration:ms,delay:at,fill:'backwards',easing:'ease-out'});
 const b=bit('dawn',s.x,s.y,s.w*1.5,26);
 play(b,[{transform:`translateY(${h/2}px)`,opacity:0},{transform:`translateY(${h*.35}px)`,opacity:1,offset:.15},{transform:`translateY(${-h*.4}px)`,opacity:1,offset:.85},{transform:`translateY(${-h*.6}px)`,opacity:0}],{duration:ms,delay:at,fill:'both',easing:'ease-out'},gone(b));
 setTimeout(()=>{ if(fxOn()) ring(s,'jade'); },at+ms-60);
 spark('heal',s,(at+ms-60)/1000);
 if(ex) play(ex,[{transform:'translateX(-50%) rotate(-12deg) scale(3)',opacity:0},{transform:'translateX(-50%) rotate(-12deg) scale(.9)',opacity:1,offset:.8},{}],{duration:200,delay:at+ms-20,fill:'backwards',easing:'ease-in'});
}
// 3) 討死の効果：よみがえった札は場に立ったまま、青白い分身がぬけ出て力を放つ
function echo(u){
 const el=fxOn()&&fieldEl(u);
 if(!el) return;
 const g=grab(el),e=ghost(g,'spirit');
 e.classList.remove('ex');
 play(e,[{transform:go(0,0,1),opacity:0},{transform:go(0,-g.h*.18,1.12),opacity:.85,offset:.3},{transform:go(0,-g.h*.5,1.3),opacity:0}],{duration:860,easing:'ease-out'},gone(e));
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
 const all=[...document.querySelectorAll(`#${sk}bar .dots i`)],ds=(all.length>=G[sk].life?all.slice(from,G[sk].life):all.slice(0,1)).map(mid),n=ds.length&&G[sk].life-from;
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
