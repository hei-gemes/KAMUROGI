// 札の見た目（和風カード共通レイアウト）
//   3枚を重ねて表示する：
//     1. いちばん下：キャラクターのイラスト（img/cards/<id>.webp。まだない札は仮の漢字）
//     2. まんなか　：全キャラ共通の枠 img/card_frame.svg（朱印・御札・下の情報欄）
//     3. いちばん上：パワー・名前・振り仮名・キーワード・効果の文字（ゲームのデータから毎回作る）
//   座標はすべて 360×504 基準（card_frame.svg と同じ viewBox）。札の大きさは .cd の幅だけで変わり、
//   イラスト・枠・文字がいっしょに拡大縮小するので、位置関係はずれない。
'use strict';

const CARD_W=360,CARD_H=504;
const CARD_FONT={
 power:'Georgia,"Times New Roman",serif',
 mincho:'"Noto Serif JP","Hiragino Mincho ProN","Yu Mincho","YuMincho",serif',
 body:'"Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif'
};
// 効果の発動条件（下の欄の1段目に出す）
const TRGN={P:'プレイ',A:'攻撃',D:'戦死',S:'常時'};

const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
let measureCtx=null;
function textCtx(){
 if(measureCtx===null){ try{ measureCtx=document.createElement('canvas').getContext('2d')||false; }catch(e){ measureCtx=false; } }
 return measureCtx;
}
// フォントの読み込みが終わったら、測り直して描き直す
const cardCache={power:new Map(),fx:new Map()};
function resetCardCache(){ cardCache.power.clear(); cardCache.fx.clear(); }
if(document.fonts&&document.fonts.ready){
 document.fonts.ready.then(()=>{ resetCardCache(); relayoutCards(); });
 // 札の文字で初めて使われたフォントが後から届いたときも測り直す
 document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',()=>{ resetCardCache(); relayoutCards(); });
}

/* ---------- パワー（朱印の中心 (38,38) に、数字の見た目の中心を合わせる） ---------- */
// 文字の基準線ではなく、実際に描かれる範囲を測って中央に置く（仕様書の setPower と同じ計算）
function powerLayout(value){
 const label=String(value);
 if(cardCache.power.has(label)) return cardCache.power.get(label);
 const ctx=textCtx();
 let size=40,r;
 if(!ctx){
  // 測れない環境の仮の補正
  size=label.length>1?30:40;
  r={size,x:38,y:38+size*0.35};
 }else{
  ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  const measure=()=>{ ctx.font=`700 ${size}px ${CARD_FONT.power}`; return ctx.measureText(label); };
  let m=measure();
  const w=(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)||m.width;
  const h=(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)||size;
  // 朱印の内枠（41）に余白を残して 34 以内に収める。2桁は自然に小さくなる
  size*=Math.min(1,34/Math.max(1,w),34/Math.max(1,h));
  m=measure();
  const L=m.actualBoundingBoxLeft,R=m.actualBoundingBoxRight,A=m.actualBoundingBoxAscent,D=m.actualBoundingBoxDescent;
  r={size,x:Number.isFinite(L+R)?38+(L-R)/2:38,y:Number.isFinite(A+D)?38+(A-D)/2:38+size*0.35};
 }
 r.size=+r.size.toFixed(2); r.x=+r.x.toFixed(2); r.y=+r.y.toFixed(2);
 cardCache.power.set(label,r);
 return r;
}

/* ---------- 名前・振り仮名（御札に縦書き） ---------- */
// 御札の尖った下端を除いた範囲（y 17.6〜126.4）の中で上下中央。長い名前は文字を小さくする
const OFUDA={top:17.62,bottom:126.38,pad:4};
function vertText(str,x,base,cls){
 if(!str) return '';
 const room=OFUDA.bottom-OFUDA.top-OFUDA.pad*2;
 const n=[...str].length;
 const size=+Math.min(base,room/n).toFixed(2);
 const cy=+((OFUDA.top+OFUDA.bottom)/2).toFixed(2);
 return `<text class="${cls}" x="${x}" y="${cy}" font-size="${size}" text-anchor="middle">${esc(str)}</text>`;
}

/* ---------- キーワード・固有効果（下の情報欄） ---------- */
function fxParts(f){
 if(!f) return null;
 const t=fxText(f),i=t.indexOf('：');
 return i<0?{cond:TRGN[f.t[0]]||'',body:t}:{cond:t.slice(0,i),body:t.slice(i+1)};
}
// 行頭に来てはいけない文字
const NO_HEAD='、。，．）」』ー…ぁぃぅぇぉっゃゅょァィゥェォッャュョ';
function wrapLines(ctx,text,maxW){
 const ch=[...text],lines=[];
 let cur='';
 for(const c of ch){
  if(cur&&ctx.measureText(cur+c).width>maxW&&!NO_HEAD.includes(c)){ lines.push(cur); cur=c; }
  else cur+=c;
 }
 if(cur) lines.push(cur);
 return lines;
}
// 効果本文：X=23〜337（幅314）。1行に収まらなければ2行にして、欄の中で文字を小さくする
const FX_W=314;
function fxLayout(body){
 if(cardCache.fx.has(body)) return cardCache.fx.get(body);
 const ctx=textCtx();
 let r=null;
 if(ctx){
  for(let size=16;size>=10;size-=0.5){
   ctx.font=`500 ${size}px ${CARD_FONT.body}`;
   const lines=wrapLines(ctx,body,FX_W);
   if(lines.length===1){ r={size,lines,ys:[473.8]}; break; }
   if(lines.length===2&&size<=14.5){ const lh=size*1.16; r={size,lines,ys:[+(471.5-lh/2+size*0.1).toFixed(2),+(471.5+lh/2+size*0.1).toFixed(2)]}; break; }
  }
 }
 // 測れない環境：文字数で大まかに決める
 if(!r){ const n=[...body].length,size=Math.min(16,Math.max(10,FX_W/n)); r={size,lines:[body],ys:[473.8]}; }
 cardCache.fx.set(body,r);
 return r;
}

/* ---------- 札1枚ぶん ---------- */
// value=表示するパワー  up=もとより高い  d=札のデータ（C[id]）
function cardFace(id,d,value,up){
 const art=ART.includes(id)
  ?`<img class="card-art" src="img/cards/${id}.webp" alt="" draggable="false" decoding="async">`
  :`<svg class="card-art ph" viewBox="0 0 ${CARD_W} ${CARD_H}" aria-hidden="true"><text x="180" y="262" text-anchor="middle" dominant-baseline="central" font-size="150">${esc(d.g)}</text></svg>`;
 return art+`<img class="card-frame" src="img/card_frame.svg" alt="" draggable="false">`+cardTextSVG(id,d,value,up);
}
function cardTextSVG(id,d,value,up){
 const p=powerLayout(value);
 const kw=d.k.length?`<text class="kw" x="23" y="419" font-size="17">${d.k.map((k,i)=>`<tspan${i?' dx="9"':''}>${esc(k)}</tspan>`).join('')}</text>`:'';
 const fp=fxParts(d.fx);
 let fx='';
 if(fp){
  const L=fxLayout(fp.body);
  fx=`<text class="cond" x="23" y="449.8" font-size="13.5">${esc(fp.cond)}</text>`
   +L.lines.map((s,i)=>`<text class="fxb" x="23" y="${L.ys[i]}" font-size="${L.size}">${esc(s)}</text>`).join('');
 }
 return `<svg class="card-text" viewBox="0 0 ${CARD_W} ${CARD_H}" aria-hidden="true" data-id="${id}" data-v="${esc(value)}"${up?' data-up="1"':''}>`
  +`<text class="pwr${up?' up':''}" x="${p.x}" y="${p.y}" font-size="${p.size}" text-anchor="middle">${esc(value)}</text>`
  +`<g class="vt">${vertText(d.n,321.8,22,'nmv')}${vertText(d.r,338.18,10,'ruby')}</g>`
  +kw+fx+`</svg>`;
}
// フォントが読み込まれた後など：画面に出ている札の文字だけを測り直して置き直す
function relayoutCards(){
 document.querySelectorAll('svg.card-text[data-id]').forEach(el=>{
  const id=el.dataset.id;
  if(C[id]) el.outerHTML=cardTextSVG(id,C[id],el.dataset.v,!!el.dataset.up);
 });
}
