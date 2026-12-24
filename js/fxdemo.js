// 演出の見本（試作用）：タイトルから、5つの演出をいつでも見られる。セーブやデッキには影響しない
'use strict';

const FXD=[['slam','ドンと置く'],['steal','憑依で奪う'],['kill','倒す'],['boss','ボス登場'],['flip','札をめくる']];
function showFxDemo(){
 const side=(key,ids)=>({key,name:key==='p'?'あなた':'見本の相手',life:3,max:3,bugs:2,bmax:2,deck:[],hand:[],field:ids.map(id=>mk(id,key)),disc:[],gone:[]});
 BID++; RUN=null;
 G={turn:'p',over:false,loser:null,msg:'下のボタンで、演出を見られます',log:[],pend:null,atk:null,hit:null,res:null,burst:null,flash:null,eg:'見',rest:[],p:side('p',['kappa']),e:side('e',['orochi','nekomata'])};
 hideScreen(); UI.mode='none';
 const bar=document.createElement('div');
 bar.id='fxd';
 bar.innerHTML=FXD.map(([k,t])=>`<button class="btn" data-fxd="${k}">${t}</button>`).join('')+'<button class="btn ghost" data-fxd="end">おわる</button>';
 $('#app').append(bar);
 render();
}
async function fxDemo(k){
 const bar=$('#fxd');
 if(!bar||!G) return;
 if(k==='end'||k==='flip'){ BID++; bar.remove(); clearFx(); G=null; render(); return k==='flip'?showTry('event'):showTitle(); }
 // 1つ終わるまで、次は押せない
 const bs=bar.querySelectorAll('button:not([data-fxd=end])');
 bs.forEach(b=>b.disabled=true);
 const fresh=(s,ids)=>{ G[s].field=ids.map(id=>mk(id,s)); };
 if(k==='slam'){
  if(G.p.field.length>3) fresh('p',['kappa']);
  const c=mk(pickOf(Object.keys(C).filter(id=>!isRnd(id))),'p'); c.t=Date.now();
  G.p.field.push(c); render(); slam(c.u); await wait(900);
 } else if(k==='steal'){
  fresh('p',['kappa']); fresh('e',['nekomata']);
  const c=mk('orochi','e');
  G.pend={c,by:'e'}; render(); await wait(700);
  const from=grabPend(); G.pend=null; G.p.field.push(c);
  await burst('憑依',`あなたが「${C[c.id].n}」を奪った`,c.u,'bug',from);
 } else if(k==='kill'){
  if(!G.e.field.length) fresh('e',['orochi','nekomata']);
  render(); await wait(300);
  await kill([G.e.field[0]]);
 } else if(k==='boss'){
  const f=FOES[pickOf(ENC.boss)];
  await wait(bossIntro(f.name,'この階のぬし'));
 }
 if($('#fxd')===bar) bs.forEach(b=>b.disabled=false);
}
