// 「ここぞ」の演出：ドンと置く、憑依で奪う、倒れて散る、ボス登場、変わり札をめくる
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
