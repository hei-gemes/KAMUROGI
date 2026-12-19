/* ---------- 戦いの場：背景画像と、ただよう光の粒 ---------- */
// 通常（ザコ・？）は藍、エリートと途中のボスは赤、最終ボスは紫
const STAGES={
 normal:{img:'img/bg-normal.webp',rgb:[170,205,255]},
 elite:{img:'img/bg-elite.webp',rgb:[255,128,64]},
 boss:{img:'img/bg-boss.webp',rgb:[196,128,255]}
};
const MOTE_N=26,TAIL=18,BG_RATIO=1672/941; // 背景画像の 縦÷横
const stageOf=()=>!RUN?'normal':RUN.kind==='boss'?(RUN.floor>=FLOORS-1?'boss':'elite'):RUN.kind==='elite'?'elite':'normal';

const stageEl=$('#stage'),moteCv=$('#mote'),moteCx=moteCv.getContext('2d');
let stageNow=null,motes=[],moteW=0,moteH=0,moteLast=0;
const calm=matchMedia('(prefers-reduced-motion: reduce)');

// 背景の真ん中のしめ縄を、画面の真ん中の帯（#mid）に合わせる
function placeStage(){
 const app=$('#app'),mid=$('#mid');
 const H=app.clientHeight,W=app.clientWidth,y=mid.offsetTop+mid.offsetHeight/2;
 // 横幅いっぱいに置き（左右の灯籠を残す）、上が足りないときだけ大きくする。下に余った手札のあたりは暗い色でつなぐ
 const h=Math.max(W*BG_RATIO,2*y);
 stageEl.style.top=(y-h/2)+'px'; stageEl.style.height=h+'px';
 if(W===moteW&&H===moteH) return;
 const dpr=Math.min(devicePixelRatio||1,2);
 moteW=W; moteH=H;
 moteCv.width=Math.round(W*dpr); moteCv.height=Math.round(H*dpr);
 moteCx.setTransform(dpr,0,0,dpr,0,0);
}

// 粒は左右のふち（灯籠のあたり）に多めに生まれ、ゆらゆら上へのぼって消える
function newMote(fresh){
 const side=Math.random()<0.6,x=side?(Math.random()<0.5?Math.random()*0.22:1-Math.random()*0.22):Math.random();
 return {x:x*moteW,y:fresh?Math.random()*moteH:moteH+10+Math.random()*40,
  vy:-(12+Math.random()*18),sw:6+Math.random()*16,ph:Math.random()*6.3,fq:0.4+Math.random()*0.8,
  r:0.8+Math.random()*1.6,a:0.35+Math.random()*0.5,age:0,life:7+Math.random()*9,tr:[],tk:0};
}

function setStage(k){
 if(k===stageNow) return;
 stageNow=k;
 if(k) $('#app').dataset.stage=k; else delete $('#app').dataset.stage;
 if(k){ stageEl.style.backgroundImage=`url("${STAGES[k].img}")`; placeStage(); motes=Array.from({length:MOTE_N},()=>newMote(true)); }
}
function syncStage(){ setStage(G?stageOf():null); if(stageNow) placeStage(); }

function moteFrame(t){
 requestAnimationFrame(moteFrame);
 const dt=Math.min((t-moteLast)/1000,0.05); moteLast=t;
 if(!stageNow||document.hidden||$('#scr').classList.contains('on')) return;
 moteCx.clearRect(0,0,moteW,moteH);
 if(calm.matches) return;
 const [r,g,b]=STAGES[stageNow].rgb;
 moteCx.globalCompositeOperation='lighter'; moteCx.lineCap='round';
 motes.forEach((m,i)=>{
  m.age+=dt; m.y+=m.vy*dt;
  const x=m.x+Math.sin(m.ph+m.age*m.fq)*m.sw;
  // 尾の点は 0.07秒ごとに残す（フレームの速さに左右されない長さ）
  m.tk+=dt; if(m.tk>=0.07||!m.tr.length){ m.tk=0; m.tr.push(x,m.y); if(m.tr.length>TAIL*2) m.tr.splice(0,2); }
  else{ m.tr[m.tr.length-2]=x; m.tr[m.tr.length-1]=m.y; }
  // 生まれてすぐと消える前はうすく
  const fade=Math.min(1,m.age/1.5,(m.life-m.age)/2)*m.a;
  if(fade<=0||m.y<-20){ motes[i]=newMote(false); return; }
  // 尾：古い点ほど細く、うすく
  const n=m.tr.length/2;
  for(let j=1;j<n;j++){
   const k=j/n;
   moteCx.strokeStyle=`rgba(${r},${g},${b},${(fade*k*0.55).toFixed(3)})`;
   moteCx.lineWidth=m.r*2*k;
   moteCx.beginPath(); moteCx.moveTo(m.tr[j*2-2],m.tr[j*2-1]); moteCx.lineTo(m.tr[j*2],m.tr[j*2+1]); moteCx.stroke();
  }
  // 頭：やわらかく光る
  const gr=moteCx.createRadialGradient(x,m.y,0,x,m.y,m.r*5);
  gr.addColorStop(0,`rgba(255,255,255,${fade.toFixed(3)})`);
  gr.addColorStop(0.25,`rgba(${r},${g},${b},${(fade*0.8).toFixed(3)})`);
  gr.addColorStop(1,`rgba(${r},${g},${b},0)`);
  moteCx.fillStyle=gr; moteCx.beginPath(); moteCx.arc(x,m.y,m.r*5,0,6.283); moteCx.fill();
 });
 moteCx.globalCompositeOperation='source-over';
}
requestAnimationFrame(moteFrame);
addEventListener('resize',()=>{ if(stageNow) placeStage(); });
