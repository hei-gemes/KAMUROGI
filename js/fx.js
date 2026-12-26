// 「ここぞ」の演出：ドンと置く、憑依で奪う、倒れて散る、ボス登場、変わり札をめくる、大当たり、ライフが割れる、ヒットストップ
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
function clearFx(){ fxo.innerHTML=''; stopSparks(); }

/* ---------- 札の写し ---------- */
// 画面の札は描き直すたびに作り直されるので、動かすのは写しのほう。消える前に grab で場所と見た目を取っておく
function grab(el){
 if(!el) return null;
 const a=$('#app').getBoundingClientRect(),r=el.getBoundingClientRect();
 return {el:el.cloneNode(true),x:r.left-a.left+r.width/2,y:r.top-a.top+r.height/2,w:el.offsetWidth,h:el.offsetHeight};
}
const fieldEl=u=>document.querySelector(`#ef [data-u="${u}"],#pf [data-u="${u}"]`);
const grabCard=u=>fxOn()?grab(fieldEl(u)):null;
const grabPend=()=>fxOn()?grab($('#mid .pend .cd')):null;
function ghost(g,cls){
 const e=g.el;
 e.removeAttribute('data-u'); e.removeAttribute('tabindex'); e.removeAttribute('role');
 e.classList.remove('cand','sel','fresh','flash','atk');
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
 sparkCard('play',u,.23);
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

/* ---------- 5b. 大当たり（キーワード3個の変わり札）：暗くなって、紫の雷が札に2回落ち、火の粉が散る ---------- */
// 稲妻の折れ線。(x0,y0) から (x1,y1) まで、少しずつ左右にずれながら落ちる
function boltPath(x0,y0,x1,y1,wob){
 const n=9;
 let d=`M${x0} ${y0}`;
 for(let i=1;i<=n;i++){ const k=i/n,w=i<n?(Math.random()-.5)*wob:0; d+=`L${(x0+(x1-x0)*k+w).toFixed(1)} ${(y0+(y1-y0)*k+(i<n?(Math.random()-.5)*14:0)).toFixed(1)}`; }
 return d;
}
// 稲妻1本（枝つき）。ぼかしは重いので使わず、太い紫と細い白の線を重ねる。at＝落ちるまでの時間
function bolt(x0,x1,y1,at){
 const mid=x0+(x1-x0)*.5,s=document.createElement('div');
 const d=boltPath(x0,-10,x1,y1,56),b=boltPath(mid,y1*.45,mid+(x0<x1?-70:70),y1*.8,26);
 s.className='jk-bolt';
 s.innerHTML=`<svg width="100%" height="100%" aria-hidden="true"><path class="g" d="${d}"/><path class="m" d="${d}"/><path class="m s" d="${b}"/><path class="w" d="${d}"/><path class="w s" d="${b}"/></svg>`;
 fxo.append(s);
 play(s,[{opacity:1},{opacity:1,offset:.3},{opacity:.35,offset:.42},{opacity:.9,offset:.55},{opacity:0}],{duration:380,delay:at,fill:'both'},()=>s.remove());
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

/* ---------- 6. ライフが減る：玉がパリッと割れて、「-1」が浮かんで消える ---------- */
// hit＝{sk, from, to}（js/core.js の hurt が記録し、render が描き直した直後に呼ぶ）
// 欄は描き直しで作り直されるので、割れる玉は #fxo に重ねる。欄のゆれ（css の shake）に合わせて一緒にゆらす
function lifeBreak(hit){
 if(!fxOn()||!hit||hit.to>=hit.from) return;
 const dots=document.querySelectorAll(`#${hit.sk}bar .dots i`),a=$('#app').getBoundingClientRect();
 const n=hit.from-hit.to,total=900+(n-1)*80;
 const box=document.createElement('div');
 box.className='lifefx '+hit.sk;
 fxo.append(box);
 let cx=0,cy=0,cnt=0;
 for(let i=hit.from-1;i>=hit.to;i--){
  const d=dots[i]; if(!d) continue;
  const r=d.getBoundingClientRect(),s=r.width,x=r.left-a.left+s/2,y=r.top-a.top+r.height/2,delay=(hit.from-1-i)*80;
  cx+=x; cy+=y; cnt++;
  const part=c=>{ const e=document.createElement('i'); e.className='shard '+c; e.style.cssText=`left:${x-s/2}px;top:${y-s/2}px;width:${s}px;height:${s}px`; box.append(e); return e; };
  // 左右の破片が、ふくらんでから割れて落ちる
  const fall=(dx,rot)=>[{transform:'none',opacity:1},{transform:'scale(1.3)',opacity:1,offset:.15},{transform:`translate(${dx}px,${s*.15}px) rotate(${rot/3}deg)`,opacity:1,offset:.35},{transform:`translate(${dx*2.5}px,${s*1.8}px) rotate(${rot}deg)`,opacity:0}];
  play(part('l'),fall(-4,-55),{duration:560,delay,fill:'backwards',easing:'ease-in'});
  play(part('r'),fall(4,55),{duration:560,delay,fill:'backwards',easing:'ease-in'});
  // 割れた瞬間の白い輪
  play(part('ring'),[{transform:'scale(.8)',opacity:0},{transform:'scale(.8)',opacity:1,offset:.3},{transform:'scale(2.6)',opacity:0}],{duration:300,delay,fill:'backwards',easing:'ease-out'});
 }
 if(!cnt){ box.remove(); return; }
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

/* ---------- 7. ヒットストップ：攻撃が当たった瞬間、ほんの一瞬だけ止まる ---------- */
// u＝攻撃役。to＝当たる先（ブロックした札、または相手のライフの欄）
// 攻撃役が相手のほうへ突っこみ、当たったところで STOP_MS だけ止まる。止まっているあいだは、ほかの動きもまとめて止める
// 返す Promise は止まり終わった瞬間に解けるので、呼んだ側はそこで破壊やライフ減少を起こす（演出オフのときは待たずにすぐ解ける）
// 元の位置へ戻る動きは、呼んだ側が描き直したあと（札が作り直されたあと）に流す
const LUNGE_MS=110,STOP_MS=90,BACK_MS=170;
function hitStop(u,to){
 const el=fxOn()&&fieldEl(u);
 if(!el||!to) return Promise.resolve();
 const r=el.getBoundingClientRect(),q=to.getBoundingClientRect();
 let dx=q.left+q.width/2-(r.left+r.width/2),dy=q.top+q.height/2-(r.top+r.height/2);
 const d=Math.hypot(dx,dy)||1,m=Math.min(d*.45,60)/d;
 dx*=m; dy*=m;
 const t=getComputedStyle(el).transform,base=t&&t!=='none'?t:'none',hit=`${base==='none'?'':base+' '}translate(${dx}px,${dy}px) scale(1.06)`;
 const me=play(el,[{transform:base,easing:'cubic-bezier(.5,0,1,1)'},{transform:hit,offset:LUNGE_MS/(LUNGE_MS+STOP_MS)},{transform:hit}],{duration:LUNGE_MS+STOP_MS,fill:'forwards'});
 setTimeout(()=>{
  const held=document.getAnimations?document.getAnimations().filter(x=>x!==me&&x.playState==='running'):[];
  held.forEach(x=>x.pause());
  setTimeout(()=>held.forEach(x=>{ if(x.playState==='paused') x.play(); }),STOP_MS);
 },LUNGE_MS);
 return wait(LUNGE_MS+STOP_MS).then(()=>{
  setTimeout(()=>{
   const now=fieldEl(u);
   if(now) play(now,[{transform:hit},{transform:base}],{duration:BACK_MS,easing:'ease-out'});
   me.cancel();
  },0);
 });
}
