// 「ここぞ」の演出：ドンと置く、憑依で奪う、倒れて散る、ボス登場、変わり札をめくる、エピック（もらうとき・場に出たとき）、ライフが割れる、体当たり
// キーワードと、札の効果の演出は js/fxskill.js
// 決まり：どれも1〜2秒で必ず終わる。終わったら要素を消し、画面の描き直しを残さない（スマホが熱くならないように）
// ・動かすのは、なるべく transform と opacity だけ（GPUだけで動くので軽い）。ずっと続く動きは作らない
// ・設定の「演出オフ」、端末の「視差効果を減らす」、画面が裏にあるときは、何も出さない
'use strict';

const fxOn=()=>SETTINGS.fx&&!calm.matches&&!document.hidden;
const fxo=$('#fxo');
// 動きを1つ流して、終わったら後始末する
function play(el,frames,opt,done){
 const a=el.animate(frames,opt);
 if(done) a.onfinish=a.oncancel=done;
 return a;
}
function clearFx(){ fxo.innerHTML=''; dash=null; stopSparks(); }

/* ---------- 札の写し ---------- */
// 画面の札は描き直すたびに作り直されるので、動かすのは写しのほう。消える前に grab で場所と見た目を取っておく
function grab(el){
 if(!el) return null;
 const a=$('#app').getBoundingClientRect(),r=el.getBoundingClientRect();
 return {el:el.cloneNode(true),x:r.left-a.left+r.width/2,y:r.top-a.top+r.height/2,w:el.offsetWidth,h:el.offsetHeight};
}
const fieldEl=u=>document.querySelector(`#ef [data-u="${u}"],#pf [data-u="${u}"]`);
// 体当たりの途中なら、飛んでいる写しのほう（ぶつかった場所で燃えるように）
const grabCard=u=>fxOn()?grab(dash&&dash.u===u?dash.e:fieldEl(u)):null;
const grabPend=()=>fxOn()?grab($('#mid .pend .cd')):null;
function ghost(g,cls){
 const e=g.el;
 e.removeAttribute('data-u'); e.removeAttribute('tabindex'); e.removeAttribute('role');
 e.classList.remove('cand','sel','fresh','flash','atk','away','ghost-cd','dashing');
 e.classList.add('ghost-cd',cls);
 e.style.cssText=`left:${g.x-g.w/2}px;top:${g.y-g.h/2}px;width:${g.w}px`;
 fxo.append(e);
 return e;
}

/* ---------- 1. 札が場に「ドン」と置かれて、画面が一瞬ゆれる ---------- */
function slam(u){
 const el=fxOn()&&fieldEl(u);
 if(!el) return;
 play(el,[{transform:'scale(2.1) rotate(-5deg)',opacity:0},{transform:'scale(1.75) rotate(-4deg)',opacity:1,offset:.35,easing:'cubic-bezier(.7,0,1,.6)'},{transform:'scale(.93)',opacity:1,offset:.8},{transform:'none',opacity:1}],{duration:300});
 sparkCard(el.classList.contains('haura')?'aura':'play',u,.23);
 shake(5,230);
}
function shake(px,delay){
 const k=(x,y)=>({transform:`translate(${x*px}px,${y*px}px)`});
 play($('#app'),[k(0,0),k(0,1),k(-.8,-.6),k(.7,.4),k(-.3,-.2),k(0,0)],{duration:240,delay:delay||0});
}

/* ---------- 2. 憑依：紫の炎に包まれて、相手の場のほうから飛んでくる ---------- */
// from＝奪う前の札（grab したもの）。u＝自分の場に入った札
function flySteal(u,from){
 const to=fxOn()&&fieldEl(u);
 if(!to||!from) return sparkCard('bug',u);
 const t=grab(to),mine=!!to.closest('#pf'),fe=$(mine?'#ef':'#pf');
 const ms=720,e=ghost(from,'possessed');
 const s=t.w/from.w,dx=t.x-from.x,dy=t.y-from.y;
 // いったん元の持ち主の場へふわっと浮かんでから、一気に飛びこむ
 const ux=-dx*.25,uy=(fe.offsetTop+fe.offsetHeight/2-from.y)*.7;
 const at=(x,y,k,r)=>`translate(${x}px,${y}px) scale(${k}) rotate(${r}deg)`;
 // 着くまで、本物の札は隠しておく
 play(to,[{opacity:0},{opacity:0,offset:.98},{opacity:1}],{duration:ms});
 play(e,[{transform:at(0,0,1,0),easing:'ease-out'},{transform:at(ux,uy,(1+s)/2,mine?-8:8),offset:.45,easing:'cubic-bezier(.6,0,.9,.5)'},{transform:at(dx,dy,s,0)}],{duration:ms},()=>e.remove());
 flameOn(e,ms/1000);
 spark('bug',t,ms/1000);
 shake(4,ms);
}

/* ---------- 3. 倒された札が、下から燃えて灰と紙吹雪になる ---------- */
function crumble(g){
 if(!g||!fxOn()) return;
 const e=ghost(g,'burning'),ms=620;
 play(e,[{clipPath:'inset(0 0 0 0)',opacity:1},{clipPath:'inset(0 0 100% 0)',opacity:.7}],{duration:ms,easing:'ease-in'},()=>e.remove());
 spark('kill',g); paper(g,ms/1000);
}

/* ---------- 4. ボス登場：名前が筆文字で大きく出る ---------- */
const BOSS_MS=2300;
// 出したら、かかる時間（ミリ秒）を返す。出さないときは 0
function bossIntro(name,sub){
 if(!fxOn()) return 0;
 const cs=[...name],H=$('#app').clientHeight,size=Math.min(104,H*.66/cs.length);
 const b=document.createElement('div');
 b.className='boss-in';
 b.innerHTML=`<p>${sub}</p><div style="font-size:${size}px">${cs.map(c=>`<b>${c}</b>`).join('')}</div>`;
 fxo.append(b);
 play(b,[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.85},{opacity:0}],{duration:BOSS_MS},()=>b.remove());
 const step=Math.min(130,650/cs.length);
 b.querySelectorAll('b').forEach((c,i)=>play(c,[{transform:'scale(2.6) rotate(8deg)',opacity:0},{transform:'scale(.95)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:260,delay:250+i*step,fill:'backwards',easing:'ease-in'}));
 play(b.querySelector('p'),[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:350,delay:400+cs.length*step,fill:'backwards'});
 const end=(250+cs.length*step+200)/1000;
 spark('boss',{x:$('#app').clientWidth/2,y:H/2,w:size,h:size*cs.length},end);
 shake(7,end*1000);
 return BOSS_MS;
}

/* ---------- 5. 変わり札をめくる：光があふれて、ひっくり返る ---------- */
// draw＝めくったあとの画面を描く処理。裏向きの札の写しを重ねてから、表と入れかえる
function flipWith(draw){
 const old=fxOn()&&scr.querySelector('.cd.back'),back=old&&old.cloneNode(true);
 draw();
 const z=scr.querySelector('.rare .zw');
 if(!back||!z) return;
 const P='perspective(800px) ',half=300,cd=z.querySelector('.cd');
 z.classList.add('flipping');
 back.removeAttribute('data-go'); back.tabIndex=-1; back.classList.add('flip-back');
 const ray=document.createElement('i'),glow=document.createElement('i');
 ray.className='flip-ray'; glow.className='flip-glow';
 z.prepend(ray); z.append(back,glow);
 const total=1300;
 play(back,[{transform:P+'rotateY(0) scale(1)'},{transform:P+'rotateY(-10deg) scale(1.06)',offset:.4,easing:'ease-in'},{transform:P+'rotateY(90deg) scale(1.12)'}],{duration:half,fill:'forwards'},()=>back.remove());
 play(cd,[{transform:P+'rotateY(-90deg) scale(1.12)',easing:'cubic-bezier(.2,.9,.3,1.2)'},{transform:P+'rotateY(0) scale(1)'}],{duration:460,delay:half,fill:'backwards'});
 play(glow,[{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:0,transform:'scale(1.7)'}],{duration:900,delay:half-150,fill:'both'},()=>glow.remove());
 play(ray,[{opacity:0,transform:'rotate(0) scale(.4)'},{opacity:1,transform:'rotate(25deg) scale(1)',offset:.35},{opacity:0,transform:'rotate(70deg) scale(1.15)'}],{duration:total-half,delay:half-100,fill:'both'},()=>ray.remove());
}

/* ---------- 5b. エピック（キーワード3個の変わり札）：暗くなって、紫の雷が札に2回落ち、火の粉が散る ---------- */
// 稲妻の折れ線。(x0,y0) から (x1,y1) まで、少しずつ左右にずれながら落ちる
function boltPath(x0,y0,x1,y1,wob,n=9){
 let d=`M${x0} ${y0}`;
 for(let i=1;i<=n;i++){ const k=i/n,w=i<n?(Math.random()-.5)*wob:0; d+=`L${(x0+(x1-x0)*k+w).toFixed(1)} ${(y0+(y1-y0)*k+(i<n?(Math.random()-.5)*14:0)).toFixed(1)}`; }
 return d;
}
// 稲妻1本（枝つき）。ぼかしは重いので使わず、太い紫と細い白の線を重ねる。at＝落ちるまでの時間 wob＝折れ曲がりの大きさ
function bolt(x0,x1,y1,at,wob=56){
 const mid=x0+(x1-x0)*.5,k=wob/56,d=boltPath(x0,-10,x1,y1,wob),b=boltPath(mid,y1*.45,mid+(x0<x1?-70:70)*k,y1*.8,26*k);
 zap(`<path class="g" d="${d}"/><path class="m" d="${d}"/><path class="m s" d="${b}"/><path class="w" d="${d}"/><path class="w s" d="${b}"/>`,at,380);
}
// 稲妻の線を、at ミリ秒後に ms のあいだ光らせる
function zap(paths,at,ms,cls=''){
 const s=document.createElement('div');
 s.className='jk-bolt '+cls;
 s.innerHTML=`<svg width="100%" height="100%" aria-hidden="true">${paths}</svg>`;
 fxo.append(s);
 play(s,[{opacity:1},{opacity:1,offset:.3},{opacity:.35,offset:.42},{opacity:.9,offset:.55},{opacity:0}],{duration:ms,delay:at,fill:'both'},()=>s.remove());
 s.style.visibility='hidden';
 setTimeout(()=>{ s.style.visibility=''; },at);
}
// delay＝札がめくられるのを待つ時間。1.8秒ほどで終わって要素を消す（札の紫のオーラは残る）
function jackpot(delay=0){
 const z=fxOn()&&scr.querySelector('.rare .zw'),cd=z&&z.querySelector('.cd.jack');
 if(!cd) return;
 const add=(cls,to)=>{ const e=document.createElement('i'); e.className=cls; to.append(e); return e; };
 const g=grab(cd),dark=add('jk-dark',fxo),aura=add('jk-aura',z),hit=delay+330,hit2=hit+300;
 z.prepend(aura);
 // ふだんは戦いの画面用の重なり順なので、終わるまでだけ、ごほうびの画面より手前に出す
 const lay=[fxo,sparkCv];
 lay.forEach(e=>e.classList.add('over'));
 setTimeout(()=>lay.forEach(e=>e.classList.remove('over')),delay+2200);
 // 暗転は、光る瞬間だけ薄くなる
 play(dark,[{opacity:0},{opacity:1,offset:.2},{opacity:.85,offset:.6},{opacity:0}],{duration:1300,delay,fill:'both'},()=>dark.remove());
 bolt(g.x+g.w*.5,g.x-g.w*.12,g.y-g.h*.3,hit);
 bolt(g.x-g.w*.8,g.x+g.w*.2,g.y-g.h*.12,hit2);
 // 光るのは1回だけ、弱めに（ちかちかさせない）
 const flash=add('jk-flash',fxo);
 play(flash,[{opacity:0},{opacity:.4,offset:.12},{opacity:0}],{duration:420,delay:hit,fill:'both',easing:'ease-out'},()=>flash.remove());
 play(aura,[{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'scale(1.1)',offset:.25},{opacity:0,transform:'scale(1.35)'}],{duration:1500,delay:hit,fill:'both',easing:'ease-out'},()=>aura.remove());
 shake(8,hit); shake(5,hit2);
 spark('jack',g,hit/1000); spark('jack',g,hit2/1000);
 setTimeout(()=>{ if(cd.isConnected&&fxOn()) flameOn(cd,.9); },hit);
}

/* ---------- 5c. エピックの札が場に出る：場が暗くなり、札が着いた瞬間に紫の雷が2回落ちて、札のまわりに電気が走る ---------- */
// レアの札なら、控えめな青い放電（rareFx）
// c＝場に出た札 land＝札が場に着くまでの時間（ミリ秒）。返すのは、見せ終わるまでの時間（エピックでないとき・演出オフのときは 0）
// 覚醒のオーラの札なら、雷の代わりに専用の演出（auraFx）
function thunder(c,land){
 if(C[c.id].aura&&fxOn()){ const g=grab(fieldEl(c.u)); return g?auraFx(g,C[c.id].aura,land):0; }
 const g=rankOf(c.id)&&fxOn()&&grab(fieldEl(c.u));
 if(!g) return 0;
 if(!isJack(c.id)) return rareFx(g,land);
 const W=$('#app').clientWidth,hit=land,hit2=land+260,top=g.y-g.h*.35;
 // 上の場（相手）は雷が短いので、折れ曲がりを小さくする
 const wob=Math.max(22,Math.min(56,top*.16)),side=g.x<W/2?1:-1;
 const add=cls=>{ const e=document.createElement('i'); e.className=cls; fxo.append(e); return e; };
 // 札のまわりだけ明るく残して、暗くする
 const dark=add('jk-dark');
 dark.style.background=`radial-gradient(circle at ${g.x}px ${g.y}px,#07020f00 ${g.w*.7}px,#07020fc7 ${g.w*2.6}px)`;
 play(dark,[{opacity:0},{opacity:1,offset:.2},{opacity:.9,offset:.6},{opacity:0}],{duration:land+900,fill:'both'},()=>dark.remove());
 bolt(g.x+side*W*.3,g.x,top,hit,wob);
 bolt(g.x-side*W*.16,g.x+side*g.w*.15,top+g.h*.2,hit2,wob);
 // 光るのは1回だけ、弱めに（ちかちかさせない）
 const flash=add('jk-flash');
 play(flash,[{opacity:0},{opacity:.35,offset:.12},{opacity:0}],{duration:400,delay:hit,fill:'both',easing:'ease-out'},()=>flash.remove());
 const aura=add('jk-aura'),z=g.w*4;
 aura.style.cssText=`left:${g.x}px;top:${g.y}px;width:${z}px;height:${z}px;margin:${-z/2}px 0 0 ${-z/2}px`;
 play(aura,[{opacity:0,transform:'scale(.3)'},{opacity:.85,transform:'scale(.9)',offset:.2},{opacity:0,transform:'scale(1.25)'}],{duration:900,delay:hit,fill:'both',easing:'ease-out'},()=>aura.remove());
 // 札のふちを走る、小さな電気
 for(let i=0;i<4;i++){
  const sx=i%2?1:-1,x=g.x+sx*g.w*.55,y=g.y+(i<2?-.45:.1)*g.h,d=boltPath(x,y,x+sx*g.w*(.1+Math.random()*.35),y+g.h*(.35+Math.random()*.2),12,5);
  zap(`<path class="m s" d="${d}"/><path class="w s" d="${d}"/>`,hit2+90+i*85,240);
 }
 shake(8,hit); shake(5,hit2);
 spark('jack',g,hit/1000); spark('bug',g,hit2/1000);
 return hit2+560;
}

/* ---------- 5d. レアの札：札のふちを青い電気が走り、まわりへ小さく放電する（暗転や落雷はなしで、エピックより控えめに） ---------- */
// g＝札の場所と大きさ at＝始まるまでの時間。返すのは、見せ終わるまでの時間
function rareFx(g,at){
 const gl=document.createElement('i'),z=g.w*2.9;
 gl.className='ao-gl'; gl.style.cssText=`left:${g.x-z/2}px;top:${g.y-z/2}px;width:${z}px;height:${z}px`; fxo.append(gl);
 play(gl,[{opacity:0,transform:'scale(.6)'},{opacity:.6,transform:'scale(1)',offset:.15},{opacity:.25,offset:.4},{opacity:.5,offset:.5},{opacity:0,transform:'scale(1.12)'}],{duration:720,delay:at,fill:'both',easing:'ease-out'},()=>gl.remove());
 // 札のふちの上の点。t＝0〜4（上・右・下・左の順に1周）
 const edgeAt=(t,o=1)=>{ t=(t%4+4)%4; const s=Math.floor(t),f=(t-s)*2-1,[u,v]=[[f,-1],[1,f],[-f,1],[-1,-f]][s]; return [g.x+u*g.w*.5*o,g.y+v*g.h*.5*o]; };
 const line=(d,s='')=>`<path class="g" d="${d}"/><path class="m${s}" d="${d}"/><path class="w${s}" d="${d}"/>`,k=g.w/68;
 [0,130,290].forEach((dt,n)=>{
  let p='';
  const turn=Math.random()*4;
  for(let i=0;i<3;i++){ // ふちに沿って走る電気
   const t=turn+i*1.33,pts=[0,.3,.6,.9].map(q=>edgeAt(t+q,1.04+Math.random()*.12));
   p+=line(pts.slice(1).map((b,j)=>boltPath(...pts[j],...b,7*k,3)).join('').replace(/(?!^)M/g,'L'));
  }
  for(let i=0;i<5-n;i++){ // 外へのびる、短い放電
   const t=turn+.5+i*4/(5-n)+Math.random()*.4,[x,y]=edgeAt(t),a=Math.atan2(y-g.y,x-g.x)+(Math.random()-.5)*.8,l=g.w*(.35+Math.random()*.4);
   p+=line(boltPath(x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,13*k,5));
  }
  zap(p,at+dt,230,'ao');
 });
 shake(3,at); spark('rare',g,at/1000);
 return at+520;
}
// もらった札の演出。エピックは紫の雷、レアは青い放電
function gotFx(id,delay=0){
 if(isJack(id)) return jackpot(delay);
 const cd=rankOf(id)&&!C[id].aura&&fxOn()&&scr.querySelector('.rare .zw .cd'); if(!cd) return;
 const lay=[fxo,sparkCv]; lay.forEach(e=>e.classList.add('over'));
 rareFx(grab(cd),delay+250);
 setTimeout(()=>lay.forEach(e=>e.classList.remove('over')),delay+1300);
}

// 覚醒のオーラ：場が赤黒くそまり、札から黒い雷（赤のふち）が、パッパッと2回、四方八方へ走って場がふるえる
//   光り方の間合いはエピックの雷と同じ。向こうは空から落ちる紫、こちらは札から外へ走る黒で見分ける
// 先の細い稲妻の形（中を黒、まわりを赤で塗る）。(x,y) から角度 a へ、長さ len。w＝根もとの太さ
function boltShape(x,y,a,len,w){
 // 真ん中をずらすのをくり返して、ふぞろいに折れ曲がった線にする（すすんだ割合 k と、横へのずれ j の並び）
 let m=[[0,0],[1,0]];
 for(let amp=len*.17;len/m.length>13;amp*=.56) m=m.flatMap((p,i)=>{ const q=m[i+1]; if(!q) return [p]; const t=.35+Math.random()*.3; return [p,[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t+(Math.random()<.5?-1:1)*amp*(.35+Math.random()*.65)]]; });
 const L=[],R=[],dx=Math.cos(a),dy=Math.sin(a),at=[];
 for(const [k,j] of m){
  const px=x+dx*len*k-dy*j,py=y+dy*len*k+dx*j,h=w/2*(1-k*.93)*(.7+Math.random()*.6);
  L.push([px-dy*h,py+dx*h]); R.unshift([px+dy*h,py-dx*h]); at.push([px,py]);
 }
 return {d:'M'+[...L,...R].map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'Z',at};
}
// 雷の光り方：伸び縮みさせず、いきなり現れて、ちらっと弱まって消える
const BOLT_ON=[{opacity:1},{opacity:1,offset:.3},{opacity:.35,offset:.42},{opacity:.9,offset:.55},{opacity:0}];
// 札のまわりへ、黒い雷を n 本いっぺんに走らせる（形は毎回ちがう）。len＝長さ w＝太さ at＝走るまでの時間
function boltWave(box,g,n,len,w,at){
 const turn=Math.random()*6.283,s=document.createElement('div');
 let g1='',r1='',k1='';
 const put=b=>{ g1+=`<path class="g" d="${b.d}"/>`; r1+=`<path class="r" d="${b.d}"/>`; k1+=`<path class="k" d="${b.d}"/>`; };
 for(let i=0;i<n;i++){
  const an=turn+(i+(Math.random()-.5)*.6)/n*6.283,l=len*(.65+Math.random()*.5),b=boltShape(g.x+Math.cos(an)*g.w*.3,g.y+Math.sin(an)*g.h*.3,an,l,w*(.75+Math.random()*.5));
  put(b);
  for(const f of [.25,.55]){ const p=b.at[Math.floor(b.at.length*(f+Math.random()*.15))]; put(boltShape(p[0],p[1],an+(Math.random()<.5?-1:1)*(.4+Math.random()*.5),l*(.5-f*.4),w*.45)); }
 }
 s.innerHTML=`<svg aria-hidden="true">${g1}${r1}${k1}</svg>`; // 重なったところの赤のふちが、黒の上に出ないように、色ごとにまとめる
 const e=s.firstChild; box.append(e);
 play(e,BOLT_ON,{duration:380,delay:at});
}
// g＝札の場所と写し a＝オーラ land＝札が場に着くまでの時間。返すのは、終わるまでの時間
function auraFx(g,a,land){
 const W=$('#app').clientWidth,H=$('#app').clientHeight,box=document.createElement('div'),hit=land+200,hit2=hit+300,end=hit2+800;
 box.className='aufx'; fxo.append(box);
 const add=(cls,s)=>{ const e=document.createElement('i'); e.className=cls; if(s) e.style.cssText=`left:${g.x-s/2}px;top:${g.y-s/2}px;width:${s}px;height:${s}px`; box.append(e); return e; };
 // 黒い雷が見えるように、場は真っ暗にせず、赤黒くそめる
 const nt=add('nt'); nt.style.background=`radial-gradient(circle at ${g.x}px ${g.y}px,#5c0a18b0 0,#22040dd0 ${W*.7}px,#0a0206e6 ${H*.8}px)`;
 play(nt,[{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.7},{opacity:0}],{duration:end,fill:'both'},()=>box.remove());
 for(const at of [hit,hit2]) play(add('gl',g.w*5.4),BOLT_ON,{duration:420,delay:at}); // 雷が走る瞬間だけ、札のうしろが赤に光る
 const far=Math.max(W*.66,H*.38);
 boltWave(box,g,11,far,g.w*.17,hit); boltWave(box,g,12,far*.95,g.w*.15,hit2);
 // 札は雷の手前。沈んで力をため、雷といっしょに浮かびあがる
 const c=ghost({...g,el:g.el.cloneNode(true)},'risen'); box.append(c);
 const T=end-land,o=t=>(t-land)/T;
 play(c,[{transform:'none',filter:'none'},{transform:'scale(.9)',filter:'brightness(.45)',offset:o(hit-10)},{transform:'scale(1.2)',filter:'brightness(1.2)',offset:o(hit+50)},{transform:'scale(1.1)',filter:'none',offset:o(hit2-10)},{transform:'scale(1.22)',filter:'brightness(1.2)',offset:o(hit2+50)},{transform:'scale(1.15)',filter:'none',offset:o(hit2+380)},{transform:'none',filter:'none'}],{duration:T,delay:land,fill:'both'});
 shake(12,hit); shake(10,hit2);
 return end-150;
}

// 覚醒のときの御札の場所。横4枚×縦3段で札ぜんたいをおおい、まん中の継ぎ目を最後の3枚でふさぐ
const SEALS=[[-.38,-.34,-9],[.37,.35,8],[.13,-.32,5],[-.13,.34,-6],[.38,-.01,-7],[-.37,.02,7],[.38,-.35,10],[-.38,.36,-10],[-.12,-.36,-4],[.13,.33,4],[-.12,.01,5],[.13,-.02,-5],[-.24,-.17,8],[.25,.17,-8],[0,0,-3]];
// 覚醒する瞬間（無限夜行で力を刻んだとき）：札がお札で封じられ、ふるえ、封印がやぶれて、黒い雷とともにオーラが目を覚ます
// g＝今の札の場所と写し el＝覚醒した札（画面にはまだ出していない要素）。返すのは、終わるまでの時間
function awakenFx(g,el){
 const W=$('#app').clientWidth,H=$('#app').clientHeight,box=document.createElement('div'),hit=2300,hit2=hit+300,end=hit+1500,k=g.w/190;
 box.className='aufx'; fxo.append(box);
 const add=(cls,w,h,x=g.x,y=g.y,t='')=>{ const e=document.createElement('i'); e.className=cls; e.textContent=t; if(w) e.style.cssText=`left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px`; box.append(e); return e; };
 const nt=add('nt'); nt.style.background=`radial-gradient(circle at ${g.x}px ${g.y}px,#3f0a14e6 0,#170307f5 ${W*.7}px,#080102fa ${H*.8}px)`;
 play(nt,[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.84},{opacity:0}],{duration:end,fill:'both'},()=>box.remove());
 for(const at of [hit,hit2]) play(add('gl',g.w*3.4,g.w*3.4),BOLT_ON,{duration:420,delay:at});
 // 封印の下で、力が脈うつ（だんだん強く）
 play(add('gl',g.w*2.3,g.w*2.3),[{opacity:0,transform:'scale(.7)'},{opacity:.35,transform:'scale(.9)',offset:.25},{opacity:.1,transform:'scale(.8)',offset:.45},{opacity:.6,transform:'scale(1)',offset:.65},{opacity:.25,transform:'scale(.9)',offset:.8},{opacity:.9,transform:'scale(1.1)'}],{duration:1050,delay:hit-1050});
 const far=Math.max(W*.66,H*.4);
 boltWave(box,g,12,far,g.w*.085,hit); boltWave(box,g,13,far,g.w*.075,hit2);
 // ふるえは、はじけるまで少しずつ大きく
 const jit=Array.from({length:22},(_,i)=>{ const a=i/21*6*k*(i%2?1:-1); return {transform:`translate(${a}px,${a*(i%3-1)*.5}px) rotate(${a*.25}deg)`}; });
 const old=ghost({...g,el:g.el.cloneNode(true)},'risen'); box.append(old);
 play(old,[{opacity:1,filter:'none'},{opacity:1,filter:'brightness(.4)',offset:.3},{opacity:1,filter:'brightness(.3)',offset:.99},{opacity:0}],{duration:hit,fill:'forwards'});
 play(old,jit,{duration:900,delay:hit-900});
 // 御札が次々に貼りつき、札をおおいかくす（はしから順ではなく、ばらばらに。だんだん速く）。やぶれるときは、上下2つに裂けて飛ぶ
 //   SEALS は貼る順に [横, 縦, 傾き]。横・縦は札の幅と高さに対する割合
 const sh=112*k,sw=sh*.537;
 SEALS.forEach(([fx,fy,deg],i)=>{
  const at=240+900*(1-(1-i/(SEALS.length-1))**1.6)*.5+i*36,T=(x,yy,r,s)=>`translate(${x}px,${yy}px) rotate(${r}deg) scale(${s})`;
  for(const sd of [-1,1]){
   const e=add('seal-s',sw,sh,g.x+g.w*fx,g.y+g.h*fy); e.style.backgroundImage=`url(img/fx/${FXIMG.seal})`;
   e.style.clipPath=sd<0?'polygon(-20% -20%,120% -20%,120% 46%,78% 53%,55% 45%,30% 55%,-20% 48%)':'polygon(-20% 47%,30% 54%,55% 44%,78% 52%,120% 45%,120% 120%,-20% 120%)';
   play(e,[{transform:T(0,-30*k,deg+12,1.9),opacity:0},{transform:T(0,0,deg,.96),opacity:1,offset:.75},{transform:T(0,0,deg,1),opacity:1}],{duration:170,delay:at,easing:'ease-in',fill:'forwards'});
   play(e,jit.map(f=>({transform:f.transform+` rotate(${deg}deg)`,opacity:1})),{duration:900,delay:hit-900});
   const a=((fx||.12*sd)*3+(Math.random()-.5)*.5)*g.w,b=(sd*.35+fy*1.2)*g.h*(.7+Math.random()*.5);
   play(e,[{transform:T(0,0,deg,1),opacity:1},{transform:T(a*.8,b,deg+sd*45,1.05),opacity:1,offset:.4,easing:'ease-in'},{transform:T(a*1.5,b+g.h*.8,deg+sd*170,.8),opacity:0}],{duration:850,delay:hit,easing:'cubic-bezier(.1,.8,.5,1)',fill:'forwards'});
  }
  if(i%3===0) shake(3,at+125);
 });
 // はじけた瞬間に、オーラをまとった札に入れかわる
 const neu=ghost({...g,el},'risen'); neu.style.opacity=0; box.append(neu);
 const T=end-hit,o=t=>t/T;
 play(neu,[{opacity:1,transform:'scale(.92)',filter:'brightness(2.2)'},{opacity:1,transform:'scale(1.16)',filter:'brightness(1.3)',offset:o(90)},{opacity:1,transform:'scale(1.08)',filter:'none',offset:o(290)},{opacity:1,transform:'scale(1.18)',filter:'brightness(1.3)',offset:o(360)},{opacity:1,transform:'scale(1.1)',filter:'none',offset:o(900)},{opacity:1,transform:'none',filter:'none'}],{duration:T,delay:hit,fill:'forwards'});
 // 光るのは1回だけ、弱めに（ちかちかさせない）
 play(add('wl'),[{opacity:.4},{opacity:0}],{duration:260,delay:hit,easing:'ease-out'});
 shake(14,hit); shake(10,hit2);
 spark('wake',g,hit/1000); spark('wake',g,hit2/1000);
 return end;
}

/* ---------- 6. ライフが減る：勾玉がふくらんで割れ、「-1」が浮かぶ。画面のふちが光る ---------- */
// 画面のふちの光。自分が減ったときは赤（残り1なら2回）、相手が減ったときは藤色で弱く
function edge(sk,last){
 const e=document.createElement('i');
 e.className='edge '+sk;
 fxo.append(e);
 const k=sk==='p'?1:.55;
 play(e,last?[{opacity:0},{opacity:1,offset:.1},{opacity:.25,offset:.45},{opacity:.9,offset:.58},{opacity:0}]:[{opacity:0},{opacity:k,offset:.15},{opacity:0}],{duration:last?1200:750,easing:'ease-out'},()=>e.remove());
}
// hit＝{sk, from, to}（js/core.js の hurt が記録し、render が描き直した直後に呼ぶ）
// 欄は描き直しで作り直されるので、割れる勾玉は #fxo に重ねる。欄のゆれ（css の shake）に合わせて一緒にゆらす
function lifeBreak(hit){
 if(!fxOn()||!hit||hit.to>=hit.from) return;
 const dots=document.querySelectorAll(`#${hit.sk}bar .dots i`),a=$('#app').getBoundingClientRect();
 const n=hit.from-hit.to,total=900+(n-1)*80;
 const box=document.createElement('div');
 box.className='lifefx '+hit.sk;
 fxo.append(box);
 let cx=0,cy=0,cnt=0;
 for(let i=hit.from-1;i>=hit.to;i--){
  const d=dots[i]||dots[0]; if(!d) continue;
  const r=d.getBoundingClientRect(),w=r.width,s=r.height*1.25,x=r.left-a.left+w/2,y=r.top-a.top+r.height/2,delay=(hit.from-1-i)*80;
  cx+=x; cy+=y; cnt++;
  const part=c=>{ const e=document.createElement('i'); e.className='shard '+c; e.style.cssText=`left:${x-s/2}px;top:${y-s/2}px;width:${s}px;height:${s}px`; box.append(e); return e; };
  // あかりが、ぱっと広がって消える
  play(part('lamp'),[{transform:'scale(.4)',opacity:0},{transform:'scale(1.5)',opacity:1,offset:.25},{transform:'scale(2.6)',opacity:0}],{duration:480,delay,fill:'both',easing:'ease-out'});
  // 左右の破片が、ふくらんでから割れて落ちる
  const fall=(dx,rot)=>[{transform:'scale(.45)',opacity:1},{transform:'scale(1.15)',opacity:1,offset:.18},{transform:`translate(${dx}px,${s*.15}px) rotate(${rot/3}deg)`,opacity:1,offset:.4},{transform:`translate(${dx*2.5}px,${s*1.6}px) rotate(${rot}deg)`,opacity:0}];
  play(part('l'),fall(-7,-55),{duration:680,delay,fill:'both',easing:'ease-in'});
  play(part('r'),fall(7,55),{duration:680,delay,fill:'both',easing:'ease-in'});
  // 割れた瞬間の白い輪
  play(part('ring'),[{transform:'scale(.8)',opacity:0},{transform:'scale(.8)',opacity:1,offset:.3},{transform:'scale(2.6)',opacity:0}],{duration:300,delay,fill:'both',easing:'ease-out'});
 }
 if(!cnt){ box.remove(); return; }
 edge(hit.sk,hit.sk==='p'&&hit.to===1);
 const t=document.createElement('b'),up=hit.sk==='e'?1:-1;
 t.className='dmg'; t.textContent='-'+n;
 t.style.cssText=`left:${cx/cnt}px;top:${cy/cnt}px`;
 box.append(t);
 // 敵の欄は画面の上の端にあるので、数字は下（戦いの場のほう）へ浮かべる
 const at=(k,v)=>`translate(-50%,-50%) translateY(${v*up}px) scale(${k})`;
 play(t,[{transform:at(.5,4),opacity:0},{transform:at(1.2,16),opacity:1,offset:.18,easing:'ease-out'},{transform:at(1,22),opacity:1,offset:.6},{transform:at(1,32),opacity:0}],{duration:total},()=>box.remove());
 const k=x=>({transform:`translateX(${x}px)`});
 play(box,[k(0),k(-6),k(6),k(-4),k(3),k(0)],{duration:450});
}

/* ---------- 7. 攻撃の体当たり：引いてから飛びこみ、当たった瞬間に一瞬止まって、画面がゆれる ---------- */
// u＝攻撃役。to＝当たる先（ブロックした札、または相手のライフの欄）。o.p＝パワー（強いほど大きくゆれる） o.red＝修羅の2回目（赤い残像を引く）
// 飛ぶのは札の写し。本物は、戻るまで .away で隠しておく（cls が付け直すので、途中で描き直されても出てこない）
// 返す Promise は止まり終わった瞬間に解けるので、呼んだ側はそこで破壊やライフ減少を起こす（演出オフのときは待たずにすぐ解ける）
const PULL_MS=150,DASH_MS=120,STOP_MS=100,BACK_MS=240;
const isOut=u=>!!G&&[...G.p.field,...G.e.field].some(c=>c.u===u&&c.out);
let dash=null; // 体当たりの途中の札 {u, e＝写し}
function hitStop(u,to,o={}){
 const el=fxOn()&&fieldEl(u);
 if(!el||!to) return Promise.resolve();
 const g=grab(el),q=to.getBoundingClientRect(),a=$('#app').getBoundingClientRect(),card=to.matches('.cd');
 const tx=q.left-a.left+q.width/2,ty=q.top-a.top+q.height/2,dx=tx-g.x,dy=ty-g.y,d=Math.hypot(dx,dy)||1;
 // 札どうしは、少し重なるところまで。ライフの欄には、札の頭が当たるところまで
 const k=Math.max(.2,(d-(card?g.h*.62:g.h*.45))/d),p=Math.min(o.p||5,12),tilt=Math.max(-9,Math.min(9,dx/14));
 const at=(m,s,r)=>`translate(${dx*m}px,${dy*m}px) scale(${s}) rotate(${r}deg)`;
 const pull=-Math.min(20/d,.2),hit=at(k,1.12,tilt),fr=[{transform:at(0,1.07,0),easing:'ease-out'},{transform:at(pull,1.16,-tilt/2),offset:PULL_MS/(PULL_MS+DASH_MS),easing:'cubic-bezier(.6,0,1,.7)'},{transform:hit}];
 const shot={duration:PULL_MS+DASH_MS,fill:'forwards'};
 if(o.red) for(let i=5;i;i--){
  const t=ghost({...g,el:el.cloneNode(true)},'rage');
  play(t,fr.map((f,n)=>({...f,opacity:n?.9-i*.14:0})),{...shot,delay:i*24,fill:'both'});
  setTimeout(()=>play(t,[{opacity:.4},{opacity:0}],{duration:160,fill:'forwards'},()=>t.remove()),PULL_MS+DASH_MS+STOP_MS);
 }
 const e=ghost(g,'dashing'),me={u,e};
 dash=me; el.classList.add('away');
 play(e,fr,shot);
 const live=()=>dash===me&&e.isConnected;
 setTimeout(()=>{
  if(!live()) return;
  const held=document.getAnimations?document.getAnimations().filter(x=>x.playState==='running'):[];
  held.forEach(x=>x.pause());
  setTimeout(()=>held.forEach(x=>{ if(x.playState==='paused') x.play(); }),STOP_MS);
 },PULL_MS+DASH_MS);
 return wait(PULL_MS+DASH_MS+STOP_MS).then(()=>{
  setTimeout(()=>{
   if(!live()) return;
   // ここは、呼んだ側が描き直したあと
   shake(3+p*.7);
   spark('hit',{x:g.x+dx*k,y:g.y+dy*k+Math.sign(dy)*g.h*.4,w:40,h:20});
   const b=card&&fieldEl(+to.dataset.u),now=fieldEl(u);
   // 残った相手の札は、はじかれてから戻る
   if(b) play(b,[{transform:'none'},{transform:`translate(${dx/d*13}px,${dy/d*13}px) rotate(${tilt||4}deg)`,offset:.25},{transform:'none'}],{duration:300,easing:'ease-out'});
   const end=()=>{ if(dash===me) dash=null; const c=fieldEl(u); if(c) c.classList.remove('away'); e.remove(); };
   // 倒れて回生を待っている札は、自分の場へは戻らず、ぶつかった場所で燃える（場の札は、復活するまで隠したまま）
   if(!now||isOut(u)){ dash=null; return e.remove(); }
   const h=grab(now);
   play(e,[{transform:hit},{transform:`translate(${h.x-g.x}px,${h.y-g.y}px) scale(1)`}],{duration:BACK_MS,easing:'cubic-bezier(.3,0,.3,1)'},end);
  },0);
 });
}
