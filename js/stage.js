/* ---------- 戦いの場：背景画像と、「ここぞ」の光の粒 ---------- */
// 通常（ザコ・？）は藍、エリートは赤、各階のボスは紫
const STAGES={
 normal:{img:'img/bg-normal.webp',rgb:[170,205,255]},
 elite:{img:'img/bg-elite.webp',rgb:[255,128,64]},
 boss:{img:'img/bg-boss.webp',rgb:[196,128,255]}
};
const BG_RATIO=1672/941; // 背景画像の 縦÷横
const stageOf=()=>!RUN?'normal':RUN.kind==='boss'?'boss':RUN.kind==='elite'?'elite':'normal';

const stageEl=$('#stage');
let stageNow=null;

// 背景の真ん中のしめ縄を、画面の真ん中の帯（#mid）に合わせる
function placeStage(){
 const app=$('#app'),mid=$('#mid');
 const H=app.clientHeight,W=app.clientWidth,y=mid.offsetTop+mid.offsetHeight/2;
 // 横幅いっぱいに置き（左右の灯籠を残す）、上が足りないときだけ大きくする。下に余った手札のあたりは暗い色でつなぐ
 const h=Math.max(W*BG_RATIO,2*y);
 stageEl.style.top=(y-h/2)+'px'; stageEl.style.height=h+'px';
}
function setStage(k){
 if(k===stageNow) return;
 stageNow=k;
 if(k) $('#app').dataset.stage=k; else{ delete $('#app').dataset.stage; stopSparks(); }
 if(k) stageEl.style.backgroundImage=`url("${STAGES[k].img}")`;
}
function syncStage(){ setStage(G?stageOf():null); if(stageNow) placeStage(); }
addEventListener('resize',()=>{ if(stageNow) placeStage(); });

/* ---------- 光の粒：札を出した・奪った・倒した・勝った瞬間だけ、短く散る ---------- */
// スマホが熱くならないように、粒があるあいだだけ描き、消えたら描き直しを完全に止める（ずっと動く演出は足さない）
// n=粒の数 life=いちばん長い粒の秒数 sp=飛ぶ速さ rgb=色（なければ戦いの場の色）
const SPARKS={
 play:{n:16,life:0.6,sp:150},
 bug:{n:26,life:0.8,sp:210,rgb:[190,150,255]},
 kill:{n:30,life:0.8,sp:260,rgb:[255,110,70]},
 win:{n:44,life:1.2,sp:330,rgb:[255,212,94]}
};
const sparkCv=$('#mote'),sparkCx=sparkCv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let sparks=[],sparkRaf=0,sparkLast=0,sparkW=0,sparkH=0;

// 粒の絵は色ごとに1回だけ作って使い回す（毎回ぼかしを計算しない）
const glows={};
function glowOf(rgb){
 const k=rgb.join();
 if(glows[k]) return glows[k];
 const c=document.createElement('canvas'),x=c.getContext('2d'); c.width=c.height=32;
 const g=x.createRadialGradient(16,16,0,16,16,16);
 g.addColorStop(0,'#fff'); g.addColorStop(0.25,`rgba(${k},.85)`); g.addColorStop(1,`rgba(${k},0)`);
 x.fillStyle=g; x.fillRect(0,0,32,32);
 return glows[k]=c;
}
// 札（u）の今の場所。倒した札は画面から消えるので、消す前に取っておく
function spotOf(u){
 const el=document.querySelector(`#ef [data-u="${u}"],#pf [data-u="${u}"]`);
 if(!el) return null;
 const a=$('#app').getBoundingClientRect(),r=el.getBoundingClientRect();
 return {x:r.left-a.left+r.width/2,y:r.top-a.top+r.height/2,w:r.width,h:r.height};
}
function spark(kind,at){
 if(!at||!stageNow||!SETTINGS.fx||calm.matches||document.hidden) return;
 const s=SPARKS[kind],img=glowOf(s.rgb||STAGES[stageNow].rgb);
 for(let i=0;i<s.n;i++){
  // 札のふちから外へ
  const ang=Math.random()*6.283,sp=s.sp*(0.4+Math.random()*0.6),cx=Math.cos(ang),cy=Math.sin(ang);
  sparks.push({img,x:at.x+cx*at.w*0.45,y:at.y+cy*at.h*0.45,vx:cx*sp,vy:cy*sp,r:4+Math.random()*6,age:0,life:s.life*(0.5+Math.random()*0.5)});
 }
 if(sparkRaf) return;
 const app=$('#app'),W=app.clientWidth,H=app.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(W!==sparkW||H!==sparkH){
  sparkW=W; sparkH=H;
  sparkCv.width=Math.round(W*dpr); sparkCv.height=Math.round(H*dpr);
  sparkCx.setTransform(dpr,0,0,dpr,0,0);
  sparkCx.globalCompositeOperation='lighter';
 }
 sparkCv.classList.add('on');
 sparkLast=performance.now();
 sparkRaf=requestAnimationFrame(sparkFrame);
}
const sparkCard=(kind,u)=>spark(kind,spotOf(u));
function stopSparks(){
 cancelAnimationFrame(sparkRaf); sparkRaf=0; sparks=[];
 sparkCx.clearRect(0,0,sparkW,sparkH);
 sparkCv.classList.remove('on');
}
function sparkFrame(t){
 const dt=Math.min(Math.max(t-sparkLast,0)/1000,0.05); sparkLast=t;
 sparkCx.clearRect(0,0,sparkW,sparkH);
 const slow=Math.pow(0.04,dt); // だんだん遅くなる
 sparks=sparks.filter(p=>(p.age+=dt)<p.life);
 if(!sparks.length) return stopSparks();
 for(const p of sparks){
  p.vx*=slow; p.vy*=slow; p.x+=p.vx*dt; p.y+=p.vy*dt;
  const k=1-p.age/p.life,r=p.r*(0.5+k*0.5);
  sparkCx.globalAlpha=k;
  sparkCx.drawImage(p.img,p.x-r,p.y-r,r*2,r*2);
 }
 sparkCx.globalAlpha=1;
 sparkRaf=requestAnimationFrame(sparkFrame);
}

// 設定の「演出オフ」：光の粒と、札やボタンの動きをすべて止める（判子の文字と説明は、動かさずに出す）
function applyFx(){
 document.documentElement.classList.toggle('still',!SETTINGS.fx);
 if(!SETTINGS.fx) stopSparks();
}
applyFx();
